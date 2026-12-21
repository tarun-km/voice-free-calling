# Persistent speech worker: Windows OneCore voices (Windows.Media.SpeechSynthesis) to WAV files.
# Reads one JSON request per line on stdin: { id, text64, lang, rate, file }; writes one JSON reply per line.
# OneCore voices include the Indian-language voices Windows installs with its speech packs, which
# Chromium's SAPI path cannot see.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]

$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
  })[0]
function Await($op, [Type]$type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait(-1) | Out-Null
  $task.Result
}
function Reply($obj) { [Console]::Out.WriteLine(($obj | ConvertTo-Json -Compress)); [Console]::Out.Flush() }

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$all = @([Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices)
$voices = @($all | ForEach-Object { @{ name = $_.DisplayName; lang = $_.Language } })
[Console]::Out.WriteLine('{"ready":true,"voices":' + (ConvertTo-Json -Compress -InputObject $voices) + '}')
[Console]::Out.Flush()

while ($null -ne ($line = [Console]::In.ReadLine())) {
  if (-not $line.Trim()) { continue }
  $req = $null
  try {
    $req = $line | ConvertFrom-Json
    $text = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($req.text64))
    $voice = $all | Where-Object { $_.Language -eq $req.lang } | Select-Object -First 1
    if (-not $voice) {
      $prefix = ($req.lang -split '-')[0]
      $voice = $all | Where-Object { $_.Language -like "$prefix-*" } | Select-Object -First 1
    }
    if (-not $voice) { Reply @{ id = $req.id; error = 'novoice' }; continue }
    $synth.Voice = $voice
    try { $synth.Options.SpeakingRate = [Math]::Max(0.5, [Math]::Min(3.0, [double]$req.rate)) } catch { }
    $stream = Await ($synth.SynthesizeTextToStreamAsync($text)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
    $size = [uint32]$stream.Size
    $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
    $null = Await ($reader.LoadAsync($size)) ([uint32])
    $bytes = New-Object byte[] $size
    $reader.ReadBytes($bytes)
    [System.IO.File]::WriteAllBytes($req.file, $bytes)
    Reply @{ id = $req.id; ok = $true }
  } catch {
    Reply @{ id = $(if ($req) { $req.id } else { '' }); error = $_.Exception.Message }
  }
}

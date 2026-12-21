import java.util.Properties

plugins {
    id("com.android.application")
}

// The shared web app is copied into the APK by `npm run android:sync` (scripts/sync-android.mjs).
val versionProps = Properties().apply {
    val f = rootProject.file("../package.json")
    val m = Regex("\"version\"\\s*:\\s*\"([^\"]+)\"").find(f.readText())
    setProperty("version", m?.groupValues?.get(1) ?: "0.0.0")
}
val appVersion: String = versionProps.getProperty("version")
val (major, minor, patch) = appVersion.split(".").map { it.toIntOrNull() ?: 0 } + listOf(0, 0, 0)

android {
    namespace = "dev.tarunkm.voicefreecalling"
    compileSdk = 36

    defaultConfig {
        applicationId = "dev.tarunkm.voicefreecalling"
        minSdk = 26
        targetSdk = 36
        versionCode = major * 10000 + minor * 100 + patch
        versionName = appVersion
    }

    // Release signing: a project key from environment variables (CI secrets) when present,
    // otherwise the local Android debug key so pre-release builds still install by sideloading.
    val keystore = System.getenv("VFC_KEYSTORE")
    signingConfigs {
        create("project") {
            if (keystore != null) {
                storeFile = file(keystore)
                storePassword = System.getenv("VFC_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("VFC_KEY_ALIAS")
                keyPassword = System.getenv("VFC_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName(if (keystore != null) "project" else "debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
}

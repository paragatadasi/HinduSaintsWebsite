plugins {
    id("com.android.application") version "9.5.3"
}

android {
    namespace = "org.hindusaints.kiosk"
    compileSdk = 36

    defaultConfig {
        applicationId = "org.hindusaints.kiosk"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "rules.pro")
            // Signed with this computer's debug key until the project has its own. See README.
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    androidResources {
        noCompress += listOf("jpg", "webp", "json", "ttf")
    }

    // -Ppack puts the whole archive (about 415 MB) inside the APK. Everyday builds leave it out.
    if (providers.gradleProperty("pack").isPresent) {
        sourceSets.getByName("main").assets.directories.add("src/pack/assets")
    }
}

dependencies {
    implementation("com.google.zxing:core:3.6.0")
    testImplementation("junit:junit:4.13.2")
}

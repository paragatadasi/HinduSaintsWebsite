import java.util.Properties

plugins {
    id("com.android.application") version "9.5.3"
}

// signing.properties names the project's own key and is never committed. See README.
val signing = rootProject.file("signing.properties").takeIf { it.isFile }?.let { file -> Properties().apply { file.inputStream().use(::load) } }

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

    signingConfigs {
        if (signing != null) create("project") {
            storeFile = rootProject.file(signing.getProperty("file"))
            storePassword = signing.getProperty("password")
            keyAlias = signing.getProperty("alias")
            keyPassword = signing.getProperty("password")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "rules.pro")
            // Without the project's key, this computer's debug key signs it.
            signingConfig = signingConfigs.getByName(if (signing != null) "project" else "debug")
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
        // This one goes into the museum. Better no app than one that only works, or can only be updated, from this computer.
        for (name in listOf("content.json", "faces.json", "museum.json")) {
            if (!file("src/pack/assets/pack/$name").isFile) throw GradleException("$name is missing in kiosk/app/src/pack/assets/pack. See \"Build it\" in kiosk/README.md.")
        }
        if (signing == null && !providers.gradleProperty("trial").isPresent) {
            throw GradleException("kiosk/signing.properties is missing, so only this computer could ever update the app. See \"Build it\" in kiosk/README.md, or add -Ptrial for a test.")
        }
        sourceSets.getByName("main").assets.directories.add("src/pack/assets")
    }
}

dependencies {
    implementation("com.google.zxing:core:3.6.0")
    testImplementation("junit:junit:4.13.2")
}

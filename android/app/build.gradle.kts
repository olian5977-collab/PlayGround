import java.util.Properties

plugins {
    id("com.android.application")
}

// Optional release signing: create android/keystore.properties (git-ignored) with
// storeFile, storePassword, keyAlias and keyPassword pointing at your upload keystore.
val keystorePropertiesFile = rootProject.file("keystore.properties")
val keystoreProperties = Properties().apply {
    if (keystorePropertiesFile.exists()) keystorePropertiesFile.inputStream().use { load(it) }
}

// Keeps the static Android assets folder in sync with the HTML5 game at the repository root.
val syncWebAssets = tasks.register<Sync>("syncWebAssets") {
    description = "Copies the HTML5 game into src/main/assets/www for packaging."
    group = "build"
    from(rootProject.projectDir.parentFile) {
        include("index.html", "manifest.webmanifest")
        include("css/**")
        include("js/**")
        include("assets/**")
        exclude("**/*.map")
    }
    into(layout.projectDirectory.dir("src/main/assets/www"))
}

tasks.named("preBuild") {
    dependsOn(syncWebAssets)
}

android {
    namespace = "com.happyfarm.ultimate"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.happyfarm.ultimate"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        if (keystorePropertiesFile.exists()) {
            create("release") {
                storeFile = rootProject.file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
        }
        release {
            isMinifyEnabled = false
            isShrinkResources = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (keystorePropertiesFile.exists()) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

}

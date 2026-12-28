plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val repoRoot = rootProject.projectDir.resolve("../..").canonicalFile
val generatedOcsAssets = layout.buildDirectory.dir("generated/ocsAssets")

val syncOcsDisplayAssets by tasks.registering(Copy::class) {
    from(repoRoot.resolve("extensions/chrome/src/content")) {
        include(
            "parser.js",
            "export.js",
            "adapters.js",
            "highlighter.js",
            "overlay.js",
            "content.js",
            "styles.css"
        )
        into("ocs")
    }
    from(repoRoot.resolve("extensions/chrome/src/shared/defaults.js")) {
        into("ocs")
    }
    into(generatedOcsAssets)
}

android {
    namespace = "io.github.deniskropp.ocsdisplay"
    compileSdk = 35

    defaultConfig {
        applicationId = "io.github.deniskropp.ocsdisplay"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        viewBinding = true
    }

    sourceSets {
        getByName("main") {
            assets.srcDir(generatedOcsAssets)
        }
    }
}

tasks.named("preBuild").configure {
    dependsOn(syncOcsDisplayAssets)
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.constraintlayout:constraintlayout:2.2.0")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}

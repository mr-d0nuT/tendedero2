// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "Tendedero",
    platforms: [.macOS(.v14)],
    products: [
        .executable(name: "Tendedero", targets: ["Tendedero"]),
        .executable(name: "TendederoCoreChecks", targets: ["TendederoCoreChecks"])
    ],
    targets: [
        .target(name: "TendederoCore", path: "Sources/TendederoCore"),
        // Resources holds the translations. scripts/build-app.sh copies them
        // into the app, so SwiftPM leaves them alone.
        .executableTarget(
            name: "Tendedero",
            dependencies: ["TendederoCore"],
            path: "Sources/Tendedero",
            exclude: ["Resources"]
        ),
        .executableTarget(
            name: "TendederoCoreChecks",
            dependencies: ["TendederoCore"],
            path: "Tests/TendederoCoreTests"
        )
    ]
)

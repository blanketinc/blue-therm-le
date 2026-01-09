require 'json'

package = JSON.parse(File.read(File.join(__dir__, 'package.json')))

Pod::Spec.new do |s|
  s.name           = "RNBlueThermLe"
  s.version        = package["version"]
  s.summary        = package["description"]
  s.homepage       = package["homepage"]
  s.license        = package["license"]
  s.authors        = package["author"]

  s.platforms      = { :ios => "13.0" }
  s.swift_version  = '5.4'

  s.source         = { :git => package["repository"]["url"], :tag => "v#{s.version}" }
  s.source_files   = "ios/**/*.{h,m,mm,swift}"

  # TurboModule configuration
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_OPTIMIZATION_LEVEL' => '-Onone'
  }

  # Core React Native dependencies
  s.dependency "React-Core"

  # Vendored ThermaLib SDK
  s.vendored_libraries = "ios/ThermaLib/libThermaLib.a"
  s.preserve_paths = "ios/ThermaLib/**/*"
  s.xcconfig = {
    'HEADER_SEARCH_PATHS' => '"$(PODS_ROOT)/Headers/Public/RNBlueThermLe/ios/ThermaLib/include"'
  }

  # Expose ThermaLib headers
  s.public_header_files = "ios/ThermaLib/include/**/*.h"

  # Required frameworks
  s.frameworks = ['CoreBluetooth']

  # New Architecture support
  if ENV['RCT_NEW_ARCH_ENABLED'] == '1'
    s.compiler_flags = '-DRCT_NEW_ARCH_ENABLED=1'
    s.pod_target_xcconfig = {
      'DEFINES_MODULE' => 'YES',
      'SWIFT_OPTIMIZATION_LEVEL' => '-Onone',
      "HEADER_SEARCH_PATHS" => "\"$(PODS_ROOT)/boost\" \"$(PODS_ROOT)/Headers/Public/RNBlueThermLe/ios/ThermaLib/include\"",
      "OTHER_CPLUSPLUSFLAGS" => "-DFOLLY_NO_CONFIG -DFOLLY_MOBILE=1 -DFOLLY_USE_LIBCPP=1",
      "CLANG_CXX_LANGUAGE_STANDARD" => "c++17"
    }

    s.dependency "React-Codegen"
    s.dependency "RCT-Folly"
    s.dependency "RCTRequired"
    s.dependency "RCTTypeSafety"
    s.dependency "ReactCommon/turbomodule/core"
  end
end

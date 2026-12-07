# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# クラッシュ報告で行番号が分かるように残す（Play Console は AAB に入る
# mapping ファイルで元の名前に戻してくれる）。ファイル名は隠す。
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

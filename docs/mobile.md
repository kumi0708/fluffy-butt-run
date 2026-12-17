# もふケツRUN！のモバイル版

Web、iOS、Android は同じ `src/` と `public/` を使います。アプリ版には Capacitor 9 でゲームを同梱します。Web 版の GitHub Pages を更新しても、インストール済みのアプリは変わりません。記録や選択キャラは各アプリの端末内に保存します。

## 開発の始め方

Node.js 24 と npm を使用します。iOS は Xcode、Android は JDK 21 と Android SDK（Platform 37.0、Build Tools 36.0.0）を用意します。

```sh
npm ci
npm test
npm run mobile:sync
```

- `npm run ios` は同期して Xcode を開きます。シミュレータを選び Run で起動できます。
- `npm run android` は同期して Android Studio を開きます。SDK の実際の場所は Android Studio または Git 管理外の `android/local.properties` で指定します。
- `npm run mobile:icons` は `public/icon.svg` からアプリアイコンと起動画面を再生成します。アイコンを変更した場合に実行してください。
- Web 版は従来どおり `npm run build` で `dist/` に出力します。アプリ版は `dist-native/` を使い、Service Worker と開発用の Lab は起動しません。

ゲームを変更したら、ネイティブ版のビルド前に `npm run mobile:sync` を再実行します。Android Studio がない環境でも次の手順でビルドできます。

```sh
cd android
./gradlew :app:assembleDebug :app:bundleRelease
```

| 用途 | 出力先 |
| --- | --- |
| Android テスト用 APK | `android/app/build/outputs/apk/debug/app-debug.apk` |
| Android 署名前の AAB | `android/app/build/outputs/bundle/release/app-release.aab` |
| iOS プロジェクト | `ios/App/App.xcodeproj` |

## 実機での確認

1. 通信を切って起動し、15匹の一覧からコツメカワウソを選びます。鑑賞モードで通常走行と着地スローを見比べ、しっぽの切り返しと足の接地を確認します。
2. 上下スワイプ、横移動、長押し、音量を試します。画面端やカメラの切り欠きと操作ボタンの位置も確認します。
3. 60秒アタック中にホームに戻り、復帰後に一時停止していることを確認します。Android の戻る操作ではキャラ一覧を閉じ、走行中ならポーズに入ります。
4. アプリを終了して起動し直し、選択キャラとベストスコアが残っていることを確認します。

## 配信用ビルド

仮の識別子は両OSとも `io.github.kumi0708.fluffybuttrun` です。初回の登録前に名前と識別子を確定します。識別子を変更する場合は Capacitor 設定、Xcode の Bundle Identifier、Android の applicationId、namespace、Java パッケージ、strings.xml を合わせます。

iOS は Apple Developer のチーム設定と署名を行い、Xcode で Archive します。Android は配信用のアップロード鍵で AAB に署名します。鍵、証明書、パスワード、ストアの API キーは公開リポジトリに入れません。テスト用 APK と未署名 AAB はそのままストアに提出するものではありません。

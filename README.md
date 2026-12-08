# Aquabeads Art Master

写真を **アクアビーズ（エポック社）** 向けの六角オフセット図案へ変換する Web アプリケーションです。画像処理・AI 背景除去・図案生成・印刷シート作成まで **完全クライアントサイド** で動作し、アップロードした写真が外部サーバーへ送信されることはありません。

## 主な機能

- **正確な六角オフセット図案生成**
  - 横ピッチ 5.0mm / 行間 4.33mm（奇数行 +2.5mm オフセット）の公式ビーズトレイ仕様（標準 559 マス）に準拠
  - CIELAB（ΔE2000）による公式ビーズ色パレットへの最近傍色マッピングと所持ビーズ絞り込み
- **おまかせ自動調整（Web Worker）**
  - 近傍平均 ΔE2000・明度構造の保存・コントラスト指標を組み合わせた品質スコアを最適化
  - 決定的シード＋座標降下探索を Web Worker 上で非同期実行し、ワンクリックで最適な図案パラメータを探索
- **イラスト化＆AI 背景除去**
  - オンデバイス ONNX Runtime Web（U²-Net / `u2netp.onnx`）による被写体切り抜き、被写体自動ズーム
  - Kuwahara 平滑化・決定的 k-means 減色・輪郭強調オプションで写真をくっきりした図案へ変換
- **原寸印刷シート＆ビーズ数集計**
  - `@media print` による 5.0mm 原寸ピッチ印刷シート出力（トレイ下に敷いてそのまま配置可能）
  - 使用ビーズ色ごとの必要個数を自動集計
- **ヘッドレス CLI & MCP サーバー（開発者向け）**
  - `npm run convert` によるローカル画像の一括図案化 CLI
  - `npm run mcp`（`mcp/server.ts`）による Model Context Protocol サーバー（`convert` / `render_original` / `auto_adjust` / `list_palette`）で AI エージェントから図案変換を反復操作可能

## 開発・検証コマンド

Node.js 22 以上を推奨します。

```bash
npm ci               # 依存パッケージのインストール
npm run dev          # Vite 開発サーバー起動
npm run lint         # oxlint による静的解析
npm test             # Vitest ユニット・結合テスト実行
npm run build        # 型チェック (tsc -b) + 本番ビルド
npm run preview      # ビルド結果のローカルプレビュー
```

### CLI / MCP サーバー

```bash
# 画像ファイルを直接変換（--auto でおまかせ自動調整）
npm run convert -- photo.jpg --auto -o out/

# MCP サーバー起動（stdio / .mcp.json 経由で利用）
npm run mcp
```

## 技術スタック

- React 19 / TypeScript / Vite 8 / Vitest / Oxlint
- `onnxruntime-web`（WASM オンデバイス推論）
- `@modelcontextprotocol/sdk` / `sharp`（ローカル CLI・MCP 用）

## ライセンス・商標について

- 本リポジトリに同梱する背景除去モデル `public/models/u2netp.onnx` は U²-Net（Apache-2.0 License）に基づきます。
- 本プロジェクトは非公式のファンツールであり、株式会社エポック社とは一切関係ありません。「アクアビーズ」は株式会社エポック社の登録商標です。
- ソースコードのライセンス表記については、公開運用方針に合わせて `LICENSE` ファイルを追加してください（現時点ではリポジトリ未設定）。

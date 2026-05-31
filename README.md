# LIXILキャンペーン進捗管理アプリ

Next.js App Router / React / Tailwind CSS / Framer Motion / lucide-react で構築した、現場ME向けのキャンペーン進捗管理アプリです。

## セットアップ

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Supabase の初期設定は `SUPABASE_SETUP_GUIDE.md` を参照してください。未設定時は API Route がモック応答を返すため、UI確認だけ先にできます。

## GAS

`app/gas/Code.gs` をスプレッドシート連携用 Apps Script に貼り付けます。

- `initializeSpreadsheet()` 初回実行で必要シート・カラム・初期マスタを生成
- 既存シート削除なし
- 既存データ破壊なし
- 不足カラムのみ追加

## 概要PDF

添付PDFは `public/campaign-assets/lwt-kyushu-campaign.pdf` に配置しています。概要画面ではこのPDFのみを参照し、AI画像は使用していません。

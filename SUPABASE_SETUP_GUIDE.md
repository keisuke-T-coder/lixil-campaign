# Supabase 初期設定ガイド

## スプレッドシートに例えると

Supabase の `Table` はスプレッドシートの「シート」、`Column` は「列」です。
販売入力は `sales_records` シートへ1行ずつ追加されます。
進捗画面は `View` という自動集計シートを読み込みます。

## Supabase 画面で行う作業

1. Supabase Dashboard で対象プロジェクトを開く。
2. 左メニューの `SQL Editor` を押す。
3. `New query` を押す。
4. このリポジトリの `supabase/setup.sql` をすべてコピーする。
5. SQL Editor の入力欄へ貼り付ける。
6. 右下の `Run` を押す。
7. 結果に `toilet product master updated` が表示されることを確認する。

## 既存プロジェクトの商品マスター更新

すでにSupabaseの初期設定を終えている場合は、新しいトイレ品番と税別定価を追加するSQLを1回だけ実行します。既存の販売履歴は削除されません。

1. Supabase Dashboardで対象プロジェクトを開く。
2. 左メニューの `SQL Editor` を押す。
3. `New query` を押す。
4. このリポジトリの `supabase/migrations/20260602_toilet_product_master.sql` をすべてコピーする。
5. SQL Editorの入力欄へ貼り付ける。
6. 右下の `Run` を押す。
7. 結果に `toilet product master updated` と表示されることを確認する。

新規プロジェクトでは、更新内容を含む `supabase/setup.sql` を実行すれば追加作業は不要です。

## 作成確認

1. 左メニューの `Table Editor` を押す。
2. `campaigns` を押し、`2026 夏キャンペーン` が1行あることを確認する。
3. `staff` を押し、`南`、`新田`、`徳重` の3行があることを確認する。
4. `products` を押し、商品マスタが登録されていることを確認する。
5. `sales_records` を押し、空のシートが作成されていることを確認する。
6. 左メニューの `Database`、`Views` を開く。
7. `v_staff_product_progress`、`v_staff_campaign_summary`、`v_ecoaqua_ranking` があることを確認する。

## Secret Key の確認

1. Supabase Dashboard 上部の `Connect` を押す。
2. `Project URL` を控える。
3. 左メニューの `Project Settings`、`API Keys` を開く。
4. `Secret keys` の `sb_secret_...` を控える。
5. Secret Key はチャット、ブラウザ、GitHubへ貼らない。

## Next.js の環境変数

`.env.local.example` を複製し、`.env.local` という名前にします。

```env
SUPABASE_URL=https://xxxxxxxx.supabase.co
SUPABASE_SECRET_KEY=sb_secret_xxxxxxxxxxxxxxxxxxxxxxxx
```

設定後に開発サーバーを再起動します。

```bash
npm run dev -- -p 3002
```

## エラー時

- `relation ... does not exist`: `supabase/setup.sql` をもう一度すべて貼り付けて `Run`。
- `SUPABASE_URL or SUPABASE_SECRET_KEY is not configured`: `.env.local` の名前と値を確認し、サーバーを再起動。
- `duplicate key`: SQL は再実行できる設計です。全文を使って再度 `Run`。
- `permission denied`: Secret Key が `sb_secret_...` で始まることを確認。

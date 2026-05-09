# 12 週執行力打卡工具

一個為教練與課程帶領者設計的學員打卡管理工具，協助追蹤學員 12 週內的目標設定、關鍵行動與每週執行狀況。

## 功能特色

- 管理多位學員，每位學員設定 12 週目標與關鍵行動
- 支援「次／週」與「固定次數」兩種打卡模式
- 自動計算每週執行分數與 12 週累積平均
- 學員個人記錄頁，完整呈現 12 週打卡歷史
- 切換週次時自動複製上週行動，減少重複填寫
- 行動裝置友善介面

## 技術架構

- React + Vite
- Tailwind CSS
- Supabase（PostgreSQL 資料庫）
- 可一鍵部署至 Vercel

---

## 自行部署教學

### 第一步：建立 Supabase 專案

1. 前往 [supabase.com](https://supabase.com) 註冊並建立新專案
2. 進入專案後，點選左側 **SQL Editor**
3. 貼上以下 SQL 並執行（點 Run）：

```sql
-- 學員表格
CREATE TABLE students (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL DEFAULT '新學員',
  sort_order bigint,
  deadline text DEFAULT ''
);

-- 關鍵行動表格
CREATE TABLE actions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id uuid REFERENCES students(id) ON DELETE CASCADE,
  week integer NOT NULL,
  goal text DEFAULT '',
  action text DEFAULT '',
  frequency_type text DEFAULT 'week',
  frequency_count integer DEFAULT 4,
  deadline text DEFAULT '',
  sort_order bigint
);

-- 打卡記錄表格
CREATE TABLE checks (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  action_id uuid REFERENCES actions(id) ON DELETE CASCADE,
  day_key text NOT NULL,
  checked boolean DEFAULT false,
  UNIQUE(action_id, day_key)
);

-- 開放讀寫權限（不需要登入即可使用）
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_all" ON students FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON actions FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "public_all" ON checks FOR ALL TO anon USING (true) WITH CHECK (true);
```

4. 前往 **Project Settings → API**，複製以下兩個值備用：
   - `Project URL`
   - `anon public` key

### 第二步：部署到 Vercel

1. 前往 [vercel.com](https://vercel.com) 登入
2. 點選 **Add New Project**，選擇 **Import Git Repository**
3. 匯入這個 repo
4. 在部署設定頁面，展開 **Environment Variables**，新增以下兩個變數：
   - `VITE_SUPABASE_URL` → 填入第一步複製的 Project URL
   - `VITE_SUPABASE_ANON_KEY` → 填入第一步複製的 anon public key
5. 點選 **Deploy**，完成後即可透過 Vercel 提供的網址使用

---

## 本機開發

```bash
# 安裝套件
npm install

# 複製環境變數範本
cp .env.example .env.local
# 編輯 .env.local，填入你的 Supabase URL 和 anon key

# 啟動開發伺服器
npm run dev
```

---

## 授權

MIT License — 自由使用、修改與分發。

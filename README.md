# TerraPulse - Bio-Habitat & Rare Specimen Lab (REST API)

**BNCC TPM Back End - Mini Project 2.** Pengembangan prototipe UI Mini Project 1 menjadi sistem Client-Server:
**Express.js** (REST API) + **MySQL** + **Prisma ORM**. Frontend Vanilla JS dari Week 1 kini membaca dan menyimpan data
secara persisten lewat `fetch()` + `async/await` (bukan lagi array in-memory).

## Tema & Model Data

Tema tetap **TerraPulse**: manajemen spesimen botani langka beserta telemetri habitatnya.

Relasi **1-to-Many**: satu `Biome` (bioma) memiliki banyak `Specimen`.

| Model      | Field                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------- |
| `Biome`    | `id`, `name` (unik), `description?`, `createdAt`, `updatedAt`, `specimens[]`                        |
| `Specimen` | `id`, `name`, `humidity`, `temperature`, `curatorEmail`, `status`, `notes?`, `biomeId` (FK), `createdAt`, `updatedAt` |

`Biome` = "Category" dan `Specimen` = "Item" pada contoh di brief. `onDelete: Restrict` mencegah bioma yang masih
memiliki spesimen terhapus (respons `409`).

## Struktur Proyek

```text
TPM_BE_MiniProject2_HafizhSyahputraNizuar_BE/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/            # dibuat otomatis oleh prisma migrate
│   └── seed.js                # 5 biome + 24 specimen
├── src/
│   ├── config/app.config.js
│   ├── controllers/           # biomeController.js, specimenController.js
│   ├── routes/                # index.js, biomeRoutes.js, specimenRoutes.js (express.Router)
│   ├── middlewares/           # errorHandler.js, validator.js
│   └── utils/                 # prismaClient.js, response.js
├── public/                    # Frontend Week 1 yang sudah terhubung ke API
│   ├── index.html
│   ├── css/style.css
│   └── src/ (api/client.js, data/state.js, ui/render.js, utils/helpers.js, app.js)
├── app.js                     # konfigurasi Express (CORS, JSON, static, routes, error handler)
├── server.js                  # entry point (listen)
├── postman_collection.json    # koleksi pengujian (positif + negatif)
├── .env.example
└── package.json
```

## Cara Menjalankan

Prasyarat: Node.js 20+ dan MySQL/MariaDB aktif (mis. XAMPP, start modul **MySQL**).

```bash
# 1. Install dependency
npm install

# 2. Siapkan environment
copy .env.example .env        # Windows (PowerShell/cmd). macOS/Linux: cp .env.example .env
# lalu sesuaikan DATABASE_URL (user, password, host, port) bila perlu

# 3. Buat database + tabel (migration) dan isi data dummy
npm run db:migrate            # prisma migrate dev  (database dibuat otomatis jika belum ada)
npm run db:seed               # prisma db seed -> 5 biome + 24 specimen

# 4. Jalankan server
npm start                     # atau: npm run dev (auto-reload)
```

Buka **http://localhost:3000** untuk UI (dilayani Express dari folder `public/`), API ada di `http://localhost:3000/api`.

UI juga bisa dibuka dari origin lain (mis. VS Code Live Server di port 5500). CORS sudah dikonfigurasi lewat variabel
`CORS_ORIGINS` di `.env`; UI otomatis mengarah ke `http://localhost:3000/api`. Untuk server API di alamat lain, set
`window.TERRAPULSE_API_BASE` sebelum memuat `src/app.js`.

Seeder aman dijalankan berulang kali (menghapus data lama lalu mengisi ulang, ID kembali mulai dari 1).

## Variabel Environment

| Variabel       | Keterangan                                                                      |
| -------------- | ------------------------------------------------------------------------------- |
| `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:PORT/NAMA_DB` (default XAMPP: `mysql://root:@localhost:3306/terrapulse_db`) |
| `PORT`         | Port server (default `3000`)                                                    |
| `CORS_ORIGINS` | Daftar origin frontend yang diizinkan, dipisah koma. Kosong = semua origin.     |

## Endpoint REST API

Base URL: `http://localhost:3000/api`

### Specimens (`/specimens`)

| Method      | Path               | Keterangan                                                                                  | Sukses |
| ----------- | ------------------ | ------------------------------------------------------------------------------------------- | ------ |
| GET         | `/specimens`       | Semua spesimen + relasi `biome`. Query opsional: `search`, `biomeId`, `status`              | 200    |
| GET         | `/specimens/:id`   | Detail spesimen                                                                             | 200    |
| POST        | `/specimens`       | Tambah spesimen                                                                             | 201    |
| PUT / PATCH | `/specimens/:id`   | PUT = semua field wajib, PATCH = sebagian field                                             | 200    |
| DELETE      | `/specimens/:id`   | Hapus spesimen                                                                              | 204    |

Body POST/PUT:

```json
{
  "name": "Selaginella Uncinata",
  "biomeId": 2,
  "humidity": 78,
  "temperature": 23.5,
  "curatorEmail": "kurator@terrapulse.lab",
  "status": "Optimal",
  "notes": "opsional"
}
```

Aturan: `name` 3-120 karakter, `biomeId` harus ada, `humidity` bilangan bulat 10-100, `temperature` 5-45,
`curatorEmail` format email valid, `status` ∈ `Optimal | Needs Mist | Critical`, `notes` maks. 255 karakter.

### Biomes (`/biomes`)

| Method      | Path           | Keterangan                                              | Sukses |
| ----------- | -------------- | ------------------------------------------------------- | ------ |
| GET         | `/biomes`      | Semua bioma + jumlah spesimen (`_count.specimens`)      | 200    |
| GET         | `/biomes/:id`  | Detail bioma + daftar spesimennya                       | 200    |
| POST        | `/biomes`      | Tambah bioma (`name` unik, 2-80 karakter)               | 201    |
| PUT / PATCH | `/biomes/:id`  | Perbarui bioma                                          | 200    |
| DELETE      | `/biomes/:id`  | Hapus bioma (ditolak `409` bila masih punya spesimen)   | 204    |

### Format Respons

```json
{ "success": true,  "message": "Spesimen berhasil ditambahkan", "data": { } }
{ "success": false, "message": "Validasi gagal. Periksa kembali input Anda.", "errors": { "humidity": "..." } }
```

| Status | Kapan                                                                                  |
| ------ | -------------------------------------------------------------------------------------- |
| 200 / 201 / 204 | Berhasil (ambil/ubah, buat, hapus)                                            |
| 400    | Validasi gagal, ID bukan angka, JSON rusak, `biomeId` tidak ada                        |
| 404    | Data atau route tidak ditemukan (termasuk Prisma `P2025`)                              |
| 409    | Nama bioma duplikat (`P2002`) atau bioma masih dipakai spesimen (`P2003`)              |
| 503    | Database tidak dapat dihubungi                                                         |
| 500    | Error tak terduga (detail hanya di log server, tidak dibocorkan ke klien)              |

Penanganan error terpusat di `src/middlewares/errorHandler.js` (setiap controller memakai `try...catch` + `next(error)`).

## Pengujian API

Import `postman_collection.json` ke Postman (atau Thunder Client), lalu jalankan lewat **Collection Runner**
secara berurutan. Koleksi berisi 31 request (positif dan negatif) dengan assertion status code, bentuk respons, dan
efek data. Jalankan `npm run db:seed` dulu agar data awal konsisten (ID 1-24 untuk spesimen, 1-5 untuk bioma).

Opsional via CLI: `npx newman run postman_collection.json`.

## Integrasi Frontend

- `public/src/api/client.js` membungkus `fetch()` + `async/await` dan melempar `ApiRequestError` berisi pesan server.
- Saat memuat/menyinkronkan data tampil **banner loading**; bila server/DB mati tampil **banner error + tombol "Coba Lagi"**.
- Error validasi dari server (400) ditampilkan inline di bawah field terkait, error lain lewat toast.
- Dropdown bioma (form dan filter) diisi dari `GET /api/biomes`.
- Rendering tetap memakai `createElement` + `textContent` (aman dari XSS).

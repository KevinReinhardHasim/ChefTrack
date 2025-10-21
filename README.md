C:\xampp\htdocs\

untuk direktori clone repo

# Project ChefTrack

## Hosting dengan Docker dan Render

### Penggunaan Lokal dengan Docker

1. Pastikan Docker dan Docker Compose sudah terinstal di sistem Anda
2. Clone repository ini
3. Jalankan perintah berikut di terminal:

```bash
docker-compose up -d
```

4. Aplikasi akan tersedia di http://localhost:8080

### Deployment ke Render

1. Buat akun Render (https://render.com)
2. Hubungkan repository GitHub Anda ke Render
3. Pada dashboard Render, pilih "Blueprint" dan pilih repository Anda
4. Render akan otomatis mengonfigurasi layanan berdasarkan file `render.yaml`
5. Setelah deployment selesai, aplikasi akan tersedia di URL yang disediakan oleh Render

### Konfigurasi Database

Database PostgreSQL akan otomatis dikonfigurasi dengan tabel-tabel yang diperlukan melalui file `init-db.sql`.

### Variabel Lingkungan

Berikut adalah variabel lingkungan yang digunakan:

- `DB_HOST`: Host database PostgreSQL
- `DB_PORT`: Port database PostgreSQL (default: 5432)
- `DB_NAME`: Nama database (default: db_chefftrack)
- `DB_USER`: Username database (default: postgres)
- `DB_PASSWORD`: Password database

Sistem manajemen restoran terintegrasi.

## Konfigurasi Cloudinary

Untuk menggunakan fitur upload gambar ke Cloudinary, ikuti langkah-langkah berikut:

1. Daftar akun di [Cloudinary](https://cloudinary.com/) (tersedia paket gratis)
2. Setelah mendaftar, dapatkan informasi berikut dari dashboard Cloudinary:
   - Cloud Name
   - API Key
   - API Secret

3. Buka file `backend/cloudinary_config.php` dan ganti placeholder dengan informasi dari akun Cloudinary Anda:

```php
$cloudinary = new Cloudinary(
    Configuration::instance([
        'cloud' => [
            'cloud_name' => 'YOUR_CLOUD_NAME', // Ganti dengan cloud name Anda
            'api_key' => 'YOUR_API_KEY',       // Ganti dengan API key Anda
            'api_secret' => 'YOUR_API_SECRET'  // Ganti dengan API secret Anda
        ],
        'url' => [
            'secure' => true
        ]
    ])
);
```

4. Pastikan sudah menjalankan `composer install` untuk menginstal dependensi Cloudinary SDK.

## Penggunaan

Setelah konfigurasi selesai, sistem upload gambar akan otomatis menggunakan Cloudinary sebagai penyimpanan.

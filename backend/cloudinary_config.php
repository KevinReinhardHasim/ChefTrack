<?php
// Konfigurasi Cloudinary
require '../vendor/autoload.php';

use Cloudinary\Cloudinary;
use Cloudinary\Configuration\Configuration;

// Konfigurasi Cloudinary
$cloudinary = new Cloudinary(
    Configuration::instance([
        'cloud' => [
            'cloud_name' => 'dcl9utcms', 
            'api_key' => '145136469353237', 
            'api_secret' => 'tHW5_PoQPcueuMaoqun3PvHgwfo'
        ],
        'url' => [
            'secure' => true
        ]
    ])
);

// Fungsi untuk upload gambar ke Cloudinary
function uploadToCloudinary($file_tmp_path, $folder = 'menu_items') {
    global $cloudinary;
    
    try {
        // Upload gambar ke Cloudinary
        $result = $cloudinary->uploadApi()->upload($file_tmp_path, [
            'folder' => $folder,
            'resource_type' => 'image'
        ]);
        
        return [
            'success' => true,
            'url' => $result['secure_url'],
            'public_id' => $result['public_id']
        ];
    } catch (Exception $e) {
        return [
            'success' => false,
            'error' => $e->getMessage()
        ];
    }
}
?> 
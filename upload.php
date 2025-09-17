<?php
require 'vendor/autoload.php';
header('Content-Type: application/json; charset=utf-8');

$response = [
    'success' => false,
    'message' => '',
    'data' => null
];

if (isset($_FILES['fileInput'])) {
    $targetDir = __DIR__ . '/uploads/';
    if (!is_dir($targetDir)) mkdir($targetDir, 0777, true);

    $fileName = basename($_FILES['fileInput']['name']);
    $targetFile = $targetDir . $fileName;

    if (move_uploaded_file($_FILES['fileInput']['tmp_name'], $targetFile)) {
        try {
            $getID3 = new getID3();

            // خاموش کردن هشدارهای getID3
            $oldErrorReporting = error_reporting();
            error_reporting(E_ALL & ~E_NOTICE & ~E_WARNING);

            $info = $getID3->analyze($targetFile);

            error_reporting($oldErrorReporting);

            // عنوان و خواننده
            $title = pathinfo($fileName, PATHINFO_FILENAME);
            $artist = 'Unknown Artist';
            if (isset($info['tags']['id3v2'])) {
                $tags = $info['tags']['id3v2'];
                if (isset($tags['title'][0])) $title = $tags['title'][0];
                if (isset($tags['artist'][0])) $artist = $tags['artist'][0];
            }

            // کاور آهنگ
            $cover = null;
            if (isset($info['id3v2']['APIC'][0]['data']) && !empty($info['id3v2']['APIC'][0]['data'])) {
                $coverData = $info['id3v2']['APIC'][0]['data'];
                $coverMime = $info['id3v2']['APIC'][0]['image_mime'];
                $cover = 'data:' . $coverMime . ';base64,' . base64_encode($coverData);
            }

            // مدت زمان آهنگ (بر حسب ثانیه)
            $duration = 0;
            if (isset($info['playtime_seconds'])) {
                $duration = round($info['playtime_seconds']);
            }

            // تاریخ آپلود
            $date = null;
            if (isset($info['tags']['id3v2']['tdrc'][0])) {
                $date = $info['tags']['id3v2']['tdrc'][0]; // سال یا تاریخ کامل
            } elseif (isset($info['tags']['id3v2']['tyer'][0])) {
                $date = $info['tags']['id3v2']['tyer'][0]; // برای فایل‌های قدیمی‌تر
            }

            $response['success'] = true;
            $response['message'] = 'فایل با موفقیت آپلود شد';
            $response['data'] = [
                'file' => 'uploads/' . $fileName,
                'title' => $title,
                'artist' => $artist,
                'cover' => $cover,
                'duration' => isset($info['playtime_seconds']) ? round($info['playtime_seconds']) : 0,
                'date' => $date
            ];
        } catch (Exception $e) {
            $response['message'] = 'خطا در خواندن اطلاعات آهنگ: ' . $e->getMessage();
        }
    } else {
        $response['message'] = 'آپلود فایل ناموفق بود.';
    }
} else {
    $response['message'] = 'هیچ فایلی ارسال نشد.';
}

echo json_encode($response, JSON_UNESCAPED_UNICODE);

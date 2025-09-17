<?php
require 'vendor/autoload.php';
header('Content-Type: application/json; charset=utf-8');

$uploadsDir = __DIR__ . '/uploads/';
$songs = [];

function formatTime($sec) {
    $m = floor($sec / 60);
    $s = $sec % 60;
    return $m . ':' . str_pad($s, 2, '0', STR_PAD_LEFT);
}

if (is_dir($uploadsDir)) {
    $files = array_diff(scandir($uploadsDir), ['.', '..']);
    $getID3 = new getID3();

    foreach ($files as $file) {
        $filePath = $uploadsDir . $file;
        if (!is_file($filePath) || !preg_match('/\.(mp3|m4a|flac|wav)$/i', $file)) continue;

        $oldErrorReporting = error_reporting();
        error_reporting(E_ALL & ~E_NOTICE & ~E_WARNING);

        $info = $getID3->analyze($filePath);

        error_reporting($oldErrorReporting);

        $title = pathinfo($file, PATHINFO_FILENAME);
        $artist = 'Unknown Artist';
        $cover = null;
        $duration = isset($info['playtime_seconds']) ? round($info['playtime_seconds']) : 0;

        if (isset($info['tags']['id3v2'])) {
            $tags = $info['tags']['id3v2'];
            if (isset($tags['title'][0])) $title = $tags['title'][0];
            if (isset($tags['artist'][0])) $artist = $tags['artist'][0];
        }

        if (isset($info['id3v2']['APIC'][0]['data']) && !empty($info['id3v2']['APIC'][0]['data'])) {
            $coverData = $info['id3v2']['APIC'][0]['data'];
            $coverMime = $info['id3v2']['APIC'][0]['image_mime'];
            $cover = 'data:' . $coverMime . ';base64,' . base64_encode($coverData);
        }

        $date = null;
        if (isset($info['tags']['id3v2']['tdrc'][0])) $date = $info['tags']['id3v2']['tdrc'][0];
        elseif (isset($info['tags']['id3v2']['tyer'][0])) $date = $info['tags']['id3v2']['tyer'][0];

        $songs[] = [
            'file' => 'uploads/' . $file,
            'title' => $title,
            'artist' => $artist,
            'cover' => $cover,
            'duration' => formatTime($duration),
            'date' => $date ?: '-'
        ];
    }
}

echo json_encode($songs, JSON_UNESCAPED_UNICODE);

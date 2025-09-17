<?php
header('Content-Type: application/json');

if (!isset($_GET['song'])) {
    echo json_encode(['success' => false, 'error' => 'Song name is required']);
    exit;
}

$songName = urlencode($_GET['song']);

// استفاده از iTunes Search API
$url = "https://itunes.apple.com/search?term={$songName}&media=music&limit=1";

// گرفتن نتیجه
$response = file_get_contents($url);
if (!$response) {
    echo json_encode(['success' => false, 'error' => 'Failed to fetch from iTunes']);
    exit;
}

$data = json_decode($response, true);

if (isset($data['results'][0])) {
    $result = $data['results'][0];
    $cover = $result['artworkUrl100'] ?? null; // کاور 100x100 پیکسل
    $cover = $cover ? str_replace('100x100bb.jpg', '500x500bb.jpg', $cover) : null; // بزرگ‌تر کردن سایز کاور

    echo json_encode([
        'success' => true,
        'name' => $result['trackName'],
        'artist' => $result['artistName'],
        'cover' => $cover ?? 'default-cover.png'
    ]);
} else {
    echo json_encode([
        'success' => false,
        'error' => 'No results found',
        'cover' => 'default-cover.png'
    ]);
}
?>

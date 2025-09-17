<?php
header("Content-Type: application/json");

$data = json_decode(file_get_contents("php://input"), true);

if (!isset($data['file'])) {
    echo json_encode(["success" => false, "error" => "File not specified"]);
    exit;
}

$filePath = $data['file'];

$uploadsDir = realpath(__DIR__ . "/uploads");
$realFile = realpath($filePath);

if ($realFile && strpos($realFile, $uploadsDir) === 0 && file_exists($realFile)) {
    if (unlink($realFile)) {
        echo json_encode(["success" => true]);
    } else {
        echo json_encode(["success" => false, "error" => "Failed to delete file"]);
    }
} else {
    echo json_encode(["success" => false, "error" => "Invalid file path"]);
}

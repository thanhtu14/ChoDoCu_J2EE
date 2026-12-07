package com.company.chodocu.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class BannerFileStorageService {
    private static final long MAX_FILE_SIZE = 10L * 1024 * 1024;
    private static final Map<String, String> EXTENSIONS = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp");

    private final Path uploadDirectory;

    public BannerFileStorageService(@Value("${app.upload.banner-dir:uploads/banners}") String uploadDirectory) {
        Path configured = Path.of(uploadDirectory);
        if (configured.isAbsolute()) {
            this.uploadDirectory = configured.normalize();
        } else {
            Path workingDirectory = Path.of("").toAbsolutePath().normalize();
            Path backendProject = workingDirectory.resolve("pom.xml");
            Path repositoryBackend = workingDirectory.resolve("backend/pom.xml");
            Path projectRoot = Files.isRegularFile(backendProject)
                    ? workingDirectory
                    : Files.isRegularFile(repositoryBackend) ? workingDirectory.resolve("backend") : workingDirectory;
            this.uploadDirectory = projectRoot.resolve(configured).normalize();
        }
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng chọn ảnh banner.");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ảnh banner không được vượt quá 10 MB.");
        }

        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        String extension = EXTENSIONS.get(contentType);
        if (extension == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP.");
        }

        String filename = UUID.randomUUID() + "." + extension;
        Path destination = uploadDirectory.resolve(filename).normalize();
        if (!destination.startsWith(uploadDirectory)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên tệp không hợp lệ.");
        }
        try {
            Files.createDirectories(uploadDirectory);
            Files.write(destination, file.getBytes(), StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
            return "/api/banner/files/" + filename;
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Không lưu được ảnh banner.", exception);
        }
    }

    public Path resolve(String filename) {
        if (!StringUtils.hasText(filename) || !filename.matches("[a-fA-F0-9-]+\\.(jpg|png|webp)")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh banner.");
        }
        Path path = uploadDirectory.resolve(filename).normalize();
        if (!path.startsWith(uploadDirectory) || !Files.isRegularFile(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh banner.");
        }
        return path;
    }
}

package com.company.chodocu.controller;

import com.company.chodocu.dto.banner.BannerResponse;
import com.company.chodocu.dto.banner.BannerUploadResponse;
import com.company.chodocu.dto.banner.BannerThemeRequest;
import com.company.chodocu.dto.banner.BannerThemeResponse;
import com.company.chodocu.dto.banner.TaoBannerRequest;
import com.company.chodocu.security.AppPermissions;
import com.company.chodocu.service.BannerFileStorageService;
import com.company.chodocu.service.BannerService;
import jakarta.validation.Valid;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Path;
import java.util.List;

@RestController
@RequestMapping("/api/banner")
public class BannerController {
    private final BannerService service;
    private final BannerFileStorageService fileStorage;

    public BannerController(BannerService service, BannerFileStorageService fileStorage) {
        this.service = service;
        this.fileStorage = fileStorage;
    }

    @GetMapping
    public List<BannerResponse> danhSach(@RequestParam(required = false) String viTri) {
        return service.danhSach(viTri);
    }

    @GetMapping("/current")
    public BannerThemeResponse chuDeHienTai() {
        return service.chuDeHienTai();
    }

    @PutMapping("/current")
    @PreAuthorize("hasAuthority('" + AppPermissions.BANNER_QUAN_LY + "')")
    public BannerThemeResponse apDungChuDe(@Valid @RequestBody BannerThemeRequest request) {
        return service.apDungChuDe(request);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('" + AppPermissions.BANNER_QUAN_LY + "')")
    public BannerUploadResponse upload(@RequestPart("file") MultipartFile file) {
        return new BannerUploadResponse(fileStorage.store(file));
    }

    @GetMapping("/files/{filename:.+}")
    public ResponseEntity<Resource> file(@PathVariable String filename) {
        Path path = fileStorage.resolve(filename);
        String contentType;
        try {
            contentType = java.nio.file.Files.probeContentType(path);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Không đọc được ảnh banner.", exception);
        }
        MediaType mediaType = contentType == null ? MediaType.APPLICATION_OCTET_STREAM : MediaType.parseMediaType(contentType);
        return ResponseEntity.ok().contentType(mediaType).body(new FileSystemResource(path));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('" + AppPermissions.BANNER_QUAN_LY + "')")
    public BannerResponse tao(@Valid @RequestBody TaoBannerRequest request) {
        return service.tao(request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('" + AppPermissions.BANNER_QUAN_LY + "')")
    public void xoa(@PathVariable Integer id) {
        service.xoa(id);
    }
}

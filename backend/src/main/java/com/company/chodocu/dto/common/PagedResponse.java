package com.company.chodocu.dto.common;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.function.Function;

public record PagedResponse<T>(List<T> items, long totalCount, int page, int pageSize, long totalPages) {
    /** Tạo response phân trang từ kết quả Page của Spring Data (page bắt đầu từ 1). */
    public static <E, T> PagedResponse<T> of(Page<E> result, Function<E, T> mapper, int page, int pageSize) {
        long total = result.getTotalElements();
        return new PagedResponse<>(result.getContent().stream().map(mapper).toList(), total, page, pageSize,
                (long) Math.ceil(total / (double) pageSize));
    }
}

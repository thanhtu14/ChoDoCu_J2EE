package com.company.chodocu.enums;

import jakarta.persistence.AttributeConverter;

/** Chuyển enum <-> mã chuỗi lưu trong cột nvarchar trạng thái. */
public abstract class MaEnumConverter<E extends Enum<E> & CoMa> implements AttributeConverter<E, String> {
    private final Class<E> type;

    protected MaEnumConverter(Class<E> type) {
        this.type = type;
    }

    @Override
    public String convertToDatabaseColumn(E value) {
        return value == null ? null : value.getMa();
    }

    @Override
    public E convertToEntityAttribute(String value) {
        if (value == null) return null;
        String code = value.trim();
        for (E item : type.getEnumConstants()) {
            if (item.getMa().equalsIgnoreCase(code) || item.name().equalsIgnoreCase(code)) return item;
        }
        throw new IllegalArgumentException("Giá trị trạng thái không hợp lệ cho " + type.getSimpleName() + ": " + value);
    }
}

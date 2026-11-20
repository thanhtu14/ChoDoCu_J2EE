IF COL_LENGTH(N'dbo.thanhToan', N'ngayHetHanThanhToan') IS NULL
BEGIN
    ALTER TABLE [dbo].[thanhToan]
    ADD [ngayHetHanThanhToan] datetime2 NULL;
END;
GO


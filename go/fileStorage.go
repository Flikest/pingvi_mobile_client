func (s *ServiceFileStorage) UpdateInFileStorage(ctx *gin.Context) {
	form, err := ctx.MultipartForm()
	if err != nil {
		s.Log.Error("invalid form", "error", err)
		ctx.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	files := form.File["files"]
	if len(files) == 0 {
		ctx.JSON(http.StatusBadRequest, gin.H{"error": "no files provided"})
		return
	}

	filePath := ctx.PostForm("filepath")
	
	// filepath is optional - for initial uploads (e.g., chat avatar),
	// the S3 path will be generated after upload
	// If filepath is provided, validate and use it; otherwise, use default path handling
	var bucketName, objectName string
	if filePath != "" {
		bucketName, objectName, err := s3urlparse.ParseS3Path(filePath)
		if err != nil {
			status := dto.FileStatus{Filename: files[0].Filename}
			status.Status = "failed"
			status.Error = "invalid filepath: " + err.Error()
			ctx.JSON(http.StatusOK, gin.H{"files": []dto.FileStatus{status}})
			return
		}
	} else {
		// For initial uploads without filepath, use default bucket/object naming
		// This allows uploads to proceed without a predefined S3 path
		bucketName = "default"
		objectName = files[0].Filename
	}
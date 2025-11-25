import { useDropzone } from "react-dropzone"
import { Upload, File, X } from "lucide-react"
import { useState, useCallback } from "react"
import"../styles/fileupload.css"

const FileUpload = ({
    onFileUpload = () => {},
    maxSize = 10 * 1024 * 1024 * 1024,
    acceptedFileTypes = [
    "application/pdf",
    "text/plain",
    "text/csv",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
    "text/html",                      
    "text/css",                      
    "application/javascript",        
    "application/json",    
    
    // image formats requested
        "image/bmp",
        ".bmp",
        "image/tiff",
        ".tif",
        ".tiff",
        // PNM family (portable pixmap/graymap, etc.)
        "image/x-portable-pixmap", // ppm
        ".ppm",
        ".pgm",
        ".pnm",
        // common web/bitmap formats
        "image/png",
        "image/jpeg",
        ".jpg",
        ".jpeg",
        "image/webp",
        // HEIF/HEIC (may depend on browser support)
        "image/heic",
        "image/heif",
    ],
}) => {

    const formatSize = (bytes) => {
        const units = ["B", "KB", "MB", "GB", "TB"];
        let size = bytes;
        let unitIndex = 0;

        while (size >= 1000 && unitIndex < units.length - 1) {
            size /= 1000;
            unitIndex++;
        }

        return `${size.toFixed(1)} ${units[unitIndex]}`;
    };

    const [files, setFiles] = useState([]);
    const [error, setError] = useState(null);
    const [isDragging, setIsDragging] = useState(false);

    const onDrop = useCallback(
        (acceptedFiles, fileRejections) => {
        setIsDragging(false);

        if (fileRejections && fileRejections.length > 0) {
            // build a concise message describing rejections
            const parts = fileRejections.map(rej => {
                const name = rej.file && rej.file.name ? rej.file.name : "Unknown";
                const reasons = rej.errors.map(e => {
                    if (e.code === "file-too-large") return `too large (max ${formatSize(maxSize)})`;
                    if (e.code === "file-invalid-type") return `invalid type`;
                    return e.message || e.code;
                }).join(", ");
                return `${name}: ${reasons}`;
            });
            setError(<strong>Some files were rejected: {parts.join("; ")}</strong>);
        } else {
            setError(null);
        }

        if (acceptedFiles && acceptedFiles.length > 0) {
            setFiles(prev => {
                const combined = [...prev, ...acceptedFiles];
                onFileUpload(combined);
                return combined;
            });
        }
        },
        [maxSize, onFileUpload]
    );

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        maxSize,
        accept: acceptedFileTypes.reduce((acc, type) => {
        acc[type] = [];
        return acc;
        }, {}),
        multiple: true,
        noClick: true, // we'll use explicit button to open dialog
    });   


    const handleDragEnter = () => setIsDragging(true);
    const handleDragLeave = () => setIsDragging(false);

    const removeFile = (e, index) => {
        e.stopPropagation();
        setFiles(prev => {
            const next = prev.filter((_, i) => i !== index);
            onFileUpload(next);
            return next;
        });
    };

    const formatFileSize = (bytes) => {
        if (bytes < 1024) return bytes + " bytes";
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
        return (bytes / 1048576).toFixed(1) + " MB";
    };

    return (
        <div className="fileupload-component">
            <div className="fileupload-container" 
                {...getRootProps()}
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
            >
                <input {...getInputProps()}/>

                {files && files.length > 0 ? (
                    <div className="upload-card">
                        <div className="file-list">
                            {files.map((f, idx) => (
                                <div className="file-info" key={idx}>
                                    <div className="file-details">
                                        <File className="file-icon"/>
                                        <div className="span-cont">
                                            <span className="file-name">{f.name}</span>
                                            <span className="file-size">{formatFileSize(f.size)}</span>
                                        </div>
                                    </div>
                                    <button onClick={(e)=>removeFile(e, idx)} className="x-button">
                                        <X/>
                                    </button>
                                </div>
                            ))}
                        </div>
                        <p className="text">
                            Click or drag to add more files
                        </p>
                    </div>
                ) : (
                    <div className="upload-card">
                        <div>
                            <Upload className="upload-icon"/>
                        </div>
                        <div >
                            <h3 className="text">Drag & Drop your files here</h3>
                            <p className="text">
                                Supported file types: ({acceptedFileTypes.map(t => t.split('/')[1] || t).join(", ")})
                            </p>
                        </div>
                        <button type="button" className="upload-button" onClick={open}>
                            Select Files
                        </button>
                    </div>
                )}
                    
            </div>

            {error && (
                <div style={{ marginTop: 12, marginBottom: 12, color: "#ff0000ff", fontSize: 20, display: "flex", alignItems: "center", gap: 4, }} >
                <X size={16} />
                {error}
                </div>
            )}



        </div>
    );
};

export default FileUpload;
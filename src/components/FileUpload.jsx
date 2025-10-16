import { useDropzone } from "react-dropzone"
import { Upload, File, X } from "lucide-react"
import { useState, useCallback } from "react"
import"../styles/fileupload.css"

const FileUpload = ({
    onFileUpload = () => {},
    // maxSize = Number.MAX_SAFE_INTEGER,
    maxSize = 10 * 1024 * 1024 * 1024,
    acceptedFileTypes = [
    "application/pdf",
    "text/plain",
    "text/csv",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
    "image/jpeg",
    "image/png",
    ],
}) => {

    const [file, setFile] = useState(null);
    const [error, setError] = useState(null);
    const [isDragging, setIsDragging] = useState(false);

    const onDrop = useCallback(
        (acceptedFiles, rejectedFiles) => {
        setIsDragging(false);

        if (rejectedFiles.length > 0) {
            const rejection = rejectedFiles[0];
            if (rejection.errors[0].code === "file-too-large") {
            setError(`File is too large. Max size is ${maxSize / 1024 / 1024} MB`);
            } else if (rejection.errors[0].code === "file-invalid-type") {
            setError("Invalid file type. Please upload a supported file format.");
            } else {
            setError("There was an error with your file. Please try again.");
            }
            return;
        }

        if (acceptedFiles.length > 0) {
            const selectedFile = acceptedFiles[0];
            setFile(selectedFile);
            setError(null);
            onFileUpload(selectedFile);
        }
        },
        [maxSize, onFileUpload]
    );



    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        maxSize,
        accept: acceptedFileTypes.reduce((acc, type) => {
        acc[type] = [];
        return acc;
        }, {}),
        multiple: false,
    });   


    const handleDragEnter = () => setIsDragging(true);
    const handleDragLeave = () => setIsDragging(false);

    const removeFile = (e) => {
        e.stopPropagation();
        setFile(null);
        // onFileUpload(null);
        console.log("file removed");
        window.location.reload();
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


                {file ? (
                    <div className="upload-card">
                        <div className="file-info">
                            <div className="file-details">
                                <File className="file-icon"/>
                                <div className="span-cont">
                                    <span className="file-name">{file.name}</span>
                                    <span className="file-size">{formatFileSize(file.size)}</span>
                                </div>
                            </div>
                            <button onClick={removeFile} className="x-button">
                                <X/>
                            </button>
                        </div>
                        <p className="text">
                            Click or drag to replace file 
                        </p>
                    </div>
                ) : (
                    <div className="upload-card">
                        <div>
                            <Upload className="upload-icon"/>
                        </div>
                        <div >
                            <h3 className="text">Drag & Drop your file here</h3>
                            <p className="text">
                                Supported file types: (PDF, TXT, CSV)
                            </p>
                        </div>
                        <button className="upload-button">
                            Select File
                        </button>
                    </div>
                )}
                    
            </div>

            {error && (
                <div style={{ marginTop: 12, color: "#000000ff", fontSize: 14, display: "flex", alignItems: "center", gap: 4, }} >
                <X size={16} />
                {error}
                </div>
            )}



        </div>
    );
};

export default FileUpload;
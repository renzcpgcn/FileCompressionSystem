import FileUpload from "./FileUpload";
import CompressionSettings from "./CompressionSettings";
import CompressionResult from "./CompressionResult";
import { memo } from "react";

const Compress = () => {
    const [file, setFile] = useState(null);
    const [fileExtension, setFileExtension] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [comprerssionCompleted, setCompressionCompleted] = useState(false);
    const [algorithm, setAlgorithm] = useState("brotli");
    const [compressionLevel, setCompressionLevel] = useState(1);

    const [brotliStats, setBrotliStats] = useState({
        originalSize: 0,
        compressedSize: 0,
        compressionRatio: 0,
        compressionTime: 0,        
        memoryUsage: 0,
    });
    const [zstdStats, setZstdStats] = useState({
        originalSize: 0,
        compressedSize: 0,
        compressionRatio: 0,
        compressionTime: 0,        
        memoryUsage: 0,
    });

    const [parallelCompression, setParallelCompression] = useState(false);

    const [brotliDownloadUrl, setBrotliDownloadUrl] = useState("");
    const [zstdDownloadUrl, setZstdDownloadUrl] = useState("");
    const [brotliPreviewUrl, setBrotliPreviewUrl] = useState("");
    const [zstdPreviewUrl, setZstdPreviewUrl] = useState("");

    const [brotliDecompressionStats, setBrotliDecompressionStats] = useState({
        decompressionTime: 0,
    });
    const [zstdDecompressionStats, setZstdDecompressionStats] = useState({
        decompressionTime: 0,
    });

    const [brotliDecompressedUrl, setBrotliDecompressedUrl] = useState("");
    const [zstdDecompressedUrl, setZstdDecompressedUrl] = useState("");

    const Brotli_levels = Array.from({ length: 11 }, (_, i) => i + 1);
    const Zstd_levels = Array.from({ length: 22 }, (_, i) => i + 1);

    const [compressionLogs, setCompressionLogs] = useState([]);

    const handleFileUpload = (UploadFile) => {
        setFile(UploadFile);
        setCompressionCompleted(false);
        setBrotliPreviewUrl("");
        setZstdPreviewUrl("");
        const ext = UploadFile.name.split('.').pop();
        setFileExtension(ext);
    };

    
}

export default Compress;
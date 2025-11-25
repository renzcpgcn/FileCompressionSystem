import "../styles/algorithmresult.css"
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "../components/ui/card"; 
import { FileText, ArrowDown, Clock, HardDrive, FileArchive } from "lucide-react";
import Progress from "./ui/progress";

const AlgorithmResult = ({
    title = "Compression Algorithm",
    originalSize = 0,
    compressedSize = 0,
    compressionRatio = 0,
    compressionSpeed = 0,
    memoryUsageBytes = 0,
    decompressionSpeed = 0,
    compressionLevel = 0,
    onDownload = () => {},
    onDecompress = () => {},
    onDownloadDecompressed = () => {},
    handleDownloadLogs = () => {},
    showDecompressionSpeed = false,
    parallelCompression = false,

    hashMatch = null,
    matchPercentage = null,
}) => {

    // Function to format bytes into human-readable format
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

    
    return (
        <Card className="algoResult-card">
            <CardHeader className="algoResult-header">
                <CardTitle className="algoResult-title">
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent className="metrics-card">

                <div className="compression-level-box">
                    Compression Level <span style={{fontWeight: 'bold'}}>{compressionLevel}</span>
                </div>

                <div className="compression-ratio-box" style={{ marginBottom: '1rem' }}>
                    <span className="compression-ratio-label">Compression Ratio </span>
                    <span className="compression-ratio-value" style={{fontWeight: 'bold'}}>
                        {originalSize > 0 && compressedSize > 0
                        ? `${(compressionRatio).toFixed(4)} or ${((compressionRatio) * 100).toFixed(2)}%`
                        : 'N/A'}
                    </span>
                </div>

                <div className="compression-level-box">
                    Reduction <span style={{fontWeight: 'bold'}}>
                        {compressionRatio ? ((1 - compressionRatio)*100).toFixed(2) + "%" : "N/A"}</span>
                </div>

                           
                {compressedSize > 0 && originalSize > 0 && (
                <div className="size-comparison-chart">
                    <h4 className="size-comparison-title">Size Comparison</h4>
                    <div className="size-bar-wrapper">
                    <div className="size-bar-label-row">
                        <span className="size-bar-label"><FileText size={16} /> Original</span>
                        <span className="size-bar-label"style={{fontWeight: 'bold'}}>{formatSize(originalSize)}</span>
                    </div>
                    <div className="size-bar-background original-bar-bg">
                        <div className="size-bar-fill original-bar-fill" style={{ width: "100%" }} />
                    </div>
                    </div>
                    <div className="size-bar-wrapper">
                    <div className="size-bar-label-row">
                        <span className="size-bar-label"> <FileText size={16} /> Compressed</span>
                        <span className="size-bar-label"style={{fontWeight: 'bold'}}>{formatSize(compressedSize)}</span>
                    </div>
                    <div className="size-bar-background compressed-bar-bg">
                        <div
                        className="size-bar-fill compressed-bar-fill"
                        style={{
                            width: `${(compressedSize / originalSize) * 100}%`,
                        }}
                        />
                    </div>
                    </div>
                </div>
                )}



                <div className="time">
                    <div>
                        <Clock size={16} />
                        <span> Compression Speed</span>
                    </div>
                    <span style={{fontWeight: 'bold'}}>
                        {compressionSpeed ? compressionSpeed.toFixed(2) + " MB/s" : "N/A" }
                    </span>
                </div>

                <div className="memory-usage-box">
                    <div>
                        <HardDrive size={16}/>
                        <span> Memory Usage</span>
                    </div>
                    <span className="memory-value">
                        {memoryUsageBytes && !isNaN(memoryUsageBytes) && memoryUsageBytes > 0
                            ? `${(memoryUsageBytes / 1024).toFixed(2)} KB`
                            : 'N/A'}
                    </span>
                </div>

                {showDecompressionSpeed && (
                    <div className="decompression-speed-box">
                        <div>
                            <Clock size={16} />
                            <span className="text-sm text-gray-500"> Decompression Speed</span>
                        </div>
                        <span className="text-sm font-bold" style={{fontWeight: 'bold'}}>
                            {decompressionSpeed ? decompressionSpeed.toFixed(2) + " MB/s" : "N/A"}
                        </span>
                    </div>
                )}

                <div className="hash-box">
                    {matchPercentage !== null && matchPercentage !== undefined ? (
                        <div className="match-percentage" style={{ fontSize: 14, color: '#000000ff', fontWeight: 'bold' }}>
                        Successfully Decompresed! Match Accuracy: {matchPercentage}%
                        </div>
                    ) : (
                        <div>
                        <span style={{ fontStyle: 'italic', color: '#555' }}>
                            Match percentage not available.
                        </span>
                        </div>
                    )}
                </div>


                <div className="buttons">
                    <button className="download-button" onClick={onDownload}>
                        Download Compressed File
                    </button>
                    <button className="download-button" style={{backgroundColor: '#0f4dca', color: '#fff'}} onClick={onDecompress}>
                        Decompress
                    </button>
                    <button className="download-button" style={{backgroundColor: '#16a34a', color: '#fff'}} onClick={onDownloadDecompressed}>
                        Download Decompressed File
                    </button>
                </div>



            </CardContent>
        </Card>
    );
};

export default AlgorithmResult;
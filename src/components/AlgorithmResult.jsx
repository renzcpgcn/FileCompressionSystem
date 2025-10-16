import "../styles/algorithmresult.css"
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "../components/ui/card"; 
import { FileText, ArrowDown, Clock, HardDrive, FileArchive } from "lucide-react";
import Progress from "./ui/progress";

const AlgorithmResult = ({
    title = "Compression Algorithm",
    originalSize = 0,
    compressedSize = 0,
    compressionRatio = 0,
    // sizeReduction = 0,
    compressionTime = 0,
    memoryUsageBytes = 0,
    decompressionSpeed = null,
    compressionLevel = 0,
    onDownload = () => {},
    onDecompress = () => {},
    onDownloadDecompressed = () => {},
    handleDownloadLogs = () => {},
    showDecompressionSpeed = false,
    parallelCompression = false,

    hashMatch = null,
}) => {

    const formatSize = (size) => {
        if (size < 1024) return `${size} B`;
        if (size < 1024 * 1024) return `${(size / 1024).toFixed(2)} KB`;
        return `${(size / (1024 * 1024)).toFixed(2)} MB`;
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
                            ? ((compressedSize / originalSize) * 100).toFixed(2) + '%'
                            : 'N/A'}
                    </span>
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


                {/* <div className="size-card">
                    <div className="size">
                        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <FileText size={16} />
                            <span>Original</span>
                        </div>
                        <p>{formatSize(originalSize)}</p>
                    </div>
                    <div className="size">
                        <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <FileText size={16} />
                            <span>Compressed</span>
                        </div>
                        <p>{formatSize(compressedSize)}</p>
                    </div>
                </div> */}

                {/* <div>
                    <div>
                        <ArrowDown size={16} />
                        <span>Size Reduction</span>
                    </div>
                    <span>{sizeReduction}%</span>
                </div> */}

                <div className="time">
                    <div>
                        <Clock size={16} />
                        <span> Compression Speed</span>
                    </div>
                    <span style={{fontWeight: 'bold'}}>{compressionTime ? (compressionTime/ 1000).toFixed(2) + "s" : "N/A" }</span>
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
                        <span className="text-sm font-bold" style={{fontWeight: 'bold'}}>{decompressionSpeed ? `${(decompressionSpeed/1000).toFixed(2)} s` : "N/A"}</span>
                    </div>
                )}

                <div className="hash-box">
                    {hashMatch === true ? (
                        <div className="hash-match match" style={{ fontWeight: 'bold' }}>
                        Success: Decompressed file matches original.
                        </div>
                    ) : hashMatch === false ? (
                        <div className="hash-match mismatch" style={{ fontWeight: 'bold' }}>
                        Warning: Decompressed file does not match original!
                        </div>
                    ) : (
                        <div>
                        <span style={{ fontStyle: 'italic', color: '#555' }}>
                            No original hash provided for verification.
                        </span>
                        </div>
                    )}
                </div>

                {/* <div className="hash-box">
                    {hashMatch ? (
                        <div className={`hash-match ${hashMatch ? 'match' : 'mismatch'}`} style={{fontWeight: 'bold'}}>
                            {hashMatch ? 'Success: Decompressed file matches original.' : 'Warning: Decompressed file does not match original!'}
                        </div>
                    ) : (
                        <div>
                            <span style={{fontStyle: 'italic', color: '#555'}}>No original hash provided for verification.</span>
                        </div>
                    )}
                </div> */}

                <div className="buttons">
                    <button className="download-button" onClick={onDownload}>
                        {/* <div style={{ alignItems: 'center'}}>
                            <FileArchive size={16} />
                        </div> */}
                            Download Compressed File
                    </button>
                    <button className="download-button" style={{backgroundColor: '#0f4dca', color: '#fff'}} onClick={onDecompress}>
                        Decompress
                    </button>
                    <button className="download-button" style={{backgroundColor: '#16a34a', color: '#fff'}} onClick={onDownloadDecompressed}>
                        Download Decompressed File
                    </button>
                </div>

                

                {/* {imagePreview && (
                    <div>
                        <p>Image Preview</p>
                        <div>
                            <img src={imagePreview} alt="Compressed Preview" />
                        </div>
                    </div>
                )} */}
                


            </CardContent>
        </Card>
    );
};

export default AlgorithmResult;
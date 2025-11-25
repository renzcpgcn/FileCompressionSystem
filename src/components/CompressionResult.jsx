import "../styles/compressionresult.css"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import AlgorithmResult from "./AlgorithmResult";
import BenchmarkSummary from "./BenchmarkSummary";
import { Info } from "lucide-react";


function getCompressionQuality(stats, decompressionStats) {
    let score = 0;
    if (stats.compressionRatio) score += stats.compressionRatio * 100;
    if (stats.compressionTime) score += 100 / stats.compressionTime;
    if (decompressionStats.decompressionTime) score += 100 / decompressionStats.decompressionTime;
    if (stats.memoryUsageBytes) score += 100 / stats.memoryUsageBytes;
    let quality = Math.min(100, Math.max(0, score / 4));
    if (!isFinite(quality)) return 'N/A';
    if (quality > 80) { return 'Excellent'; }
    if (quality > 60) { return 'Good'; }
    if (quality > 40) { return 'Average'; }
    return 'Poor';
}

const CompressionResult = ({
    benchmarkMode = "quick",
    originalFile,
    brotliLevel,
    zstdLevel,
    brotliStats = {
        originalSize: 1,
        compressedSize: 1,
        compressionRatio: 1,
        compressionSpeed: 1,
        memoryUsageBytes: 1,
        hashMatch: null,
        compressionLevel: 1,
    },
    zstdStats = {
        originalSize: 1,
        compressedSize: 1,
        compressionRatio: 1,
        compressionSpeed: 1,
        memoryUsageBytes: 1,
        hashMatch: null,
        compressionLevel: 1,
    },

    isLoading = false,
    onDownload = () => {},
    onDecompress = () => {},
    onDownloadDecompressed = () => {},

    brotliDecompressionStats = { decompressionSpeed: 0, decompressedHash: null, hashMatch: null, matchPercentage: null},
    zstdDecompressionStats = { decompressionSpeed: 0, decompressedHash: null, hashMatch: null, matchPercentage: null},
    compressionLevel = 1,
    algorithm = "brotli",
    brotliPreviewUrl = "",
    parallelCompression = false,
    compressionLogs = [],
    handleDownloadLogs = () => {},
    updateLogsWithDecompression = () => {},
}) => {

    // Helper to format file sizes
    const formatFileSize = (bytes) => {
        const units = ["B", "KB", "MB", "GB", "TB"];
        let size = bytes;
        let unitIndex = 0;

        while (size >= 1000 && unitIndex < units.length - 1) {
            size /= 1000;
            unitIndex++;
        }

        return `${size.toFixed(1)} ${units[unitIndex]}`;
    };

    const fileName = originalFile?.name || "Unnamed file";
    
    return (
        <div>
            {originalFile ? (
                parallelCompression ? (
                    <Tabs defaultValue={"logs"} className="w-full">
                        <TabsList>
                            {benchmarkMode !== "benchmark" && (
                                <TabsTrigger value="side-by-side" title="hdahdha">Side by side</TabsTrigger>
                            )}
                            <TabsTrigger value="logs">Logs</TabsTrigger>
                        </TabsList>

                        {benchmarkMode !== "benchmark" && (
                            <TabsContent value="side-by-side" className="result-container" data-orientation="horizontal">
                                <div className="side-by-side-grid">
                                    <AlgorithmResult
                                        title="Brotli"
                                        originalSize={brotliStats.originalSize}
                                        compressionRatio={brotliStats.compressionRatio}
                                        compressedSize={brotliStats.compressedSize}
                                        compressionSpeed={brotliStats.compressionSpeed}
                                        memoryUsageBytes={brotliStats.memoryUsageBytes}
                                        compressionLevel={brotliStats.compressionLevel}
                                        onDownload={() => onDownload('brotli', 'brotli')}
                                        onDecompress={() => onDecompress('brotli')}
                                        onDownloadDecompressed={() => onDownloadDecompressed('brotli')}
                                        decompressionSpeed={brotliDecompressionStats.decompressionSpeed}
                                        decompressedHash={brotliDecompressionStats.decompressedHash}    
                                        hashMatch={brotliDecompressionStats.hashMatch}
                                        matchPercentage={brotliDecompressionStats.matchPercentage}
                                        showDecompressionSpeed={true}
                                        parallelCompression={parallelCompression}
                                        compressionLogs={compressionLogs}
                                    />
                                    
                                    <AlgorithmResult
                                        title="Zstandard"
                                        originalSize={zstdStats.originalSize}
                                        compressionRatio={zstdStats.compressionRatio}
                                        compressedSize={zstdStats.compressedSize}
                                        compressionSpeed={zstdStats.compressionSpeed}
                                        memoryUsageBytes={zstdStats.memoryUsageBytes}
                                        compressionLevel={zstdStats.compressionLevel}
                                        onDownload={() => onDownload('zstd', 'zstd')}
                                        onDecompress={() => onDecompress('zstd')}
                                        onDownloadDecompressed={() => onDownloadDecompressed('zstd')}
                                        decompressionSpeed={zstdDecompressionStats.decompressionSpeed}
                                        decompressedHash={zstdDecompressionStats.decompressedHash}    
                                        hashMatch={zstdDecompressionStats.hashMatch}
                                        matchPercentage={zstdDecompressionStats.matchPercentage}
                                        showDecompressionSpeed={true}
                                        parallelCompression={parallelCompression}
                                        compressionLogs={compressionLogs}
                                    />
                                </div>
                            </TabsContent>
                        )}

                        <TabsContent value="comparison">
                            <div className="comparison-table-container">
                                <h2 className="text-lg font-bold mb-4 text-center">Comparison of compressed file </h2>
                                <table className="comparison-table w-full text-sm">
                                    <thead>
                                        <tr className="bg-slate-100">
                                            <th className="p-2">Metric</th>
                                            <th className="p-2">Brotli</th>
                                            <th className="p-2">Zstandard</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td className="p-2 font-medium">Compression Ratio</td>
                                            <td className="p-2">{(brotliStats.compressionRatio * 100).toFixed(2)}%</td>
                                            <td className="p-2">{(zstdStats.compressionRatio * 100).toFixed(2)}%</td>
                                        </tr>
                                        <tr>
                                            <td className="p-2 font-medium">Compression Speed</td>
                                            <td className="p-2">{brotliStats.compressionSpeed ? brotliStats.compressionSpeed.toFixed(2) + 'MB/s' : 'N/A'}</td>
                                            <td className="p-2">{zstdStats.compressionSpeed ? zstdStats.compressionSpeed.toFixed(2) + 'MB/s' : 'N/A'}</td>
                                        </tr>
                                        <tr>
                                            <td className="p-2 font-medium">Decompression Speed</td>
                                            <td className="p-2">{brotliDecompressionStats.decompressionSpeed ? brotliDecompressionStats.decompressionSpeed.toFixed(2) + 'MB/s' : 'N/A'}</td>
                                            <td className="p-2">{zstdDecompressionStats.decompressionSpeed ? zstdDecompressionStats.decompressionSpeed.toFixed(2) + 'MB/s' : 'N/A'}</td>
                                        </tr>
                                        <tr>
                                            <td className="p-2 font-medium">Memory Usage</td>
                                            <td className="p-2">{brotliStats.memoryUsageBytes ? (brotliStats.memoryUsageBytes / 1024).toFixed(2) + ' KB' : 'N/A'}</td>
                                            <td className="p-2">{zstdStats.memoryUsageBytes ? (zstdStats.memoryUsageBytes / 1024).toFixed(2) + ' KB' : 'N/A'}</td>
                                        </tr>
                                        <tr>
                                            <td className="p-2 font-medium">Compression Quality</td>
                                            <td className="p-2">{getCompressionQuality(brotliStats, brotliDecompressionStats)}</td>
                                            <td className="p-2">{getCompressionQuality(zstdStats, zstdDecompressionStats)}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </TabsContent>

                        <TabsContent value="logs">
                            
                            {benchmarkMode === "quick" ? (
                                
                                <table className="compression-log-table">
                                    <thead>
                                        <tr>
                                            <th>Algorithm</th>
                                            <th>Compression Level</th>
                                            <th>Original Size</th>
                                            <th>Compressed Size</th>
                                            <th>Compression Ratio</th>
                                            <th>Compression Speed (s)</th>
                                            <th>Memory (bytes)</th>
                                            <th>Decompression Speed (s)</th>
                                            {/* <th>Hash Match</th> */}
                                            <th>Decompressed File Match Percentage</th>
                                            <th>Compressed File</th>
                                            <th>Decompressed File</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {compressionLogs.map((log, i) => (
                                        <tr key={i}>
                                            <td>{log.algorithm}</td>
                                            <td>{log.compressionLevel}</td>
                                            <td>{formatFileSize(log.originalSize)}</td>
                                            <td>{formatFileSize(log.compressedSize)}</td>
                                            <td>{log.compressionRatio.toFixed(3)}</td>
                                            <td>{log.compressionSpeed.toFixed(2)}</td>
                                            <td>{log.memoryUsageBytes}</td>
                                            <td>{log.decompressionSpeed ? log.decompressionSpeed.toFixed(2) : "N/A"}</td>
                                            {/* <td>{log.decompressionSpeed.toFixed(2)}</td> */}
                                            {/* <td>{log.hashMatch ? "✅" : "❌"}</td> */}
                                            {/* <td>{log.hashMatch === true ? "✅" : log.hashMatch === false ? "❌" : "⏳"}</td> */}
                                            <td>{log.matchPercentage}%</td>
                                            <td><a href={log.downloadUrl} download>Download</a></td>
                                            <td><a href={log.decompressedOutput} download>Download</a></td>
                                        </tr>
                                        ))}
                                    </tbody>
                                </table> 
                            ) : (
                              <BenchmarkSummary originalFile={originalFile} fileName={fileName} logs={compressionLogs} />  
                            )}
                                
                                <div className="buttons" style={{justifyContent: 'center', marginTop: 20}}>
                                    <button className="download-button" style={{backgroundColor: '#0f4dca', color: '#fff'}} onClick={updateLogsWithDecompression}>
                                        Decompress logged files
                                    </button>
                                </div>



                                {parallelCompression && compressionLogs.length > 0 && (
                                <div style={{ textAlign: "center", marginTop: 20, display: "flex", gap: 10, justifyContent: "center" }}>
                                <button className="json-btn"
                                    onClick={() => handleDownloadLogs("json")}
                                >
                                    Download Logs (JSON)
                                </button>
                                <button
                                    className="csv-btn"
                                    onClick={() => handleDownloadLogs("csv")}
                                >
                                    Download Logs (CSV)
                                </button>
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {algorithm === "brotli" ? (
                            <AlgorithmResult
                                title="Brotli"
                                originalSize={brotliStats.originalSize}
                                compressionRatio={brotliStats.compressionRatio}
                                compressedSize={brotliStats.compressedSize}
                                compressionSpeed={brotliStats.compressionSpeed}
                                memoryUsageBytes={brotliStats.memoryUsageBytes}
                                compressionLevel={brotliLevel}
                                onDownload={() => onDownload('brotli', 'brotli')}
                                onDecompress={() => onDecompress('brotli')}
                                onDownloadDecompressed={() => onDownloadDecompressed('brotli')}
                                decompressionSpeed={brotliDecompressionStats.decompressionSpeed}
                                decompressedHash={brotliDecompressionStats.decompressedHash}    
                                hashMatch={brotliDecompressionStats.hashMatch}
                                mathhPercentage={brotliDecompressionStats.matchPercentage}
                                showDecompressionSpeed={true}
                            />
                        ) : (
                            <AlgorithmResult
                                title="Zstandard"
                                originalSize={zstdStats.originalSize}
                                compressionRatio={zstdStats.compressionRatio}
                                compressedSize={zstdStats.compressedSize}
                                compressionTime={zstdStats.compressionTime}
                                memoryUsageBytes={zstdStats.memoryUsageBytes}
                                compressionLevel={zstdLevel}
                                onDownload={() => onDownload('zstd', 'zstd')}
                                onDecompress={() => onDecompress('zstd')}
                                onDownloadDecompressed={() => onDownloadDecompressed('zstd')}
                                decompressionSpeed={zstdDecompressionStats.decompressionSpeed}
                                decompressedHash={zstdDecompressionStats.decompressedHash}    
                                hashMatch={zstdDecompressionStats.hashMatch}
                                matchPercentage={zstdDecompressionStats.matchPercentage}
                                showDecompressionSpeed={true}
                            />
                        )}
                    </div>
                )
            ) : (
                <div className="no-file-container">
                <div className="icon-wrapper">
                    <Info size={48} />
                </div>
                <h3 className="no-file-title">No File Selected</h3>
                <p className="no-file-description">
                    Upload a file using the file uploader above to see compression
                    results and comparison between Brotli and Zstandard
                    algorithms.
                </p>
                </div>
            )}
        </div>
    );
};

export default CompressionResult;
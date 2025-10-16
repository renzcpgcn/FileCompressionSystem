import React from "react";
import { useState, useEffect } from "react";

import "../styles/compresspage.css";
import "../styles/cards.css"

import FileUpload from "../components/FileUpload"
import CompressionSettings from "../components/CompressionSettings"
import CompressionResult from "../components/CompressionResult"

// import { compressWithBrotliLike, compressWithLZW } from "../algorithms/compressors";
// import { decompressBrotliLike, decompressLZW } from "../algorithms/decompressors";


import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "../components/ui/card";
import { ImageUpscaleIcon } from "lucide-react";

const CompressionUtility = () => {
    const [file, setFile] = useState(null);
    const [fileExtension, setFileExtension] = useState("");

    const [algorithm, setAlgorithm] = useState("brotli");
    const [compressionLevel, setCompressionLevel] = useState(1);
    const [parallelCompression, setParallelCompression] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [compressionCompleted, setCompressionCompleted] = useState(false);

    const [compressedData, setCompressedData] = useState(null);
    const [decompressedData, setDecompressedData] = useState(null);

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
    const [brotliDownloadUrl, setBrotliDownloadUrl] = useState("");
    const [zstdDownloadUrl, setZstdDownloadUrl] = useState("");
    const [brotliPreviewUrl, setBrotliPreviewUrl] = useState("");
    const [zstdPreviewUrl, setZstdPreviewUrl] = useState("");
    const [brotliDecompressionStats, setBrotliDecompressionStats] = useState({ decompressionTime: 0});
    const [zstdDecompressionStats, setZstdDecompressionStats] = useState({ decompressionTime: 0});
    const [brotliDecompressedUrl, setBrotliDecompressedUrl] = useState("");
    const [zstdDecompressedUrl, setZstdDecompressedUrl] = useState("");

    const [compressionLogs, setCompressionLogs] = useState([]);


    const handleFileUpload = (uploadedFile) => {
        // Always reset all states, even if file is the same or different
        setFile(null);
        setCompressionCompleted(false);
        setBrotliPreviewUrl("");
        setZstdPreviewUrl("");
        setFileExtension("");
        setBrotliStats({ originalSize: 0, compressedSize: 0, compressionRatio: 0, compressionTime: 0, memoryUsage: 0 });
        setZstdStats({ originalSize: 0, compressedSize: 0, compressionRatio: 0, compressionTime: 0, memoryUsage: 0 });
        setBrotliDownloadUrl("");
        setZstdDownloadUrl("");
        setBrotliDecompressionStats({ decompressionTime: 0 });
        setZstdDecompressionStats({ decompressionTime: 0 });
        setBrotliDecompressedUrl("");
        setZstdDecompressedUrl("");
        setCompressionLogs([]);
        if (!uploadedFile) return;
        // Use a timeout to ensure state is reset before setting new file
        setTimeout(() => {
            setFile(uploadedFile);
            setCompressionCompleted(false);
            setBrotliPreviewUrl("");
            setZstdPreviewUrl("");
            const extension = uploadedFile.name.split('.').pop() || "";
            setFileExtension(extension);
        }, 0);
    };

    // Run one compression + log it
    const runAndLogCompression = async (algo, file, level) => {
        const start = performance.now();
        let result;

        if (algo === "brotli") {
        result = await compressWithBrotliLike(file, level);
        } else if (algo === "zstd") {
        result = await compressWithLZW(file, level);
        } else {
        throw new Error("Unknown algorithm: " + algo);
        }

        const end = performance.now();
        const elapsed = end - start;

        // ---- Simulated memory usage (placeholder) ----
        const memoryUsage = (result.compressedSize / 1024).toFixed(2) + " KB";

        // ---- Decompression step ----
        const downloadResponse = await fetch(result.downloadUrl);
        const compressedBlob = await downloadResponse.blob();

        let decompressionResult;
        const decStart = performance.now();
        if (algo === "brotli") {
        decompressionResult = await decompressBrotliLike(compressedBlob);
        } else {
        decompressionResult = await decompressLZW(compressedBlob);
        }
        const decEnd = performance.now();
        const decElapsed = decEnd - decStart;

        // ---- Log entry ----
        const logEntry = {
        algorithm: algo,
        inputFile: file.name,
        compressionLevel: level,
        originalSize: result.originalSize,
        compressedSize: result.compressedSize,
        compressionRatio: result.compressionRatio,
        compressionTime: elapsed,
        memoryUsage,
        decompressionTime: decElapsed,
        decompressedOutput: decompressionResult.downloadUrl,
        downloadUrl: result.downloadUrl,
        };

        setCompressionLogs(prev => [...prev, logEntry]);
        return result;
    };

    // Compression
    const handleCompress = async () => {
        if (!file) {
        console.log("No file selected for compression.");
        return;
        }

        setIsProcessing(true);
        setCompressionCompleted(false);

        // Begin Compression
        try {
        if (parallelCompression) {
            const [brotliResult, lzwResult] = await Promise.all([
                compressWithBrotliLike(file, compressionLevel),
                compressWithLZW(file, compressionLevel),
            ]);
            // push both to logs
            setCompressionLogs([
                { algorithm: "BrotliLike", ...brotliResult },
                { algorithm: "LZW", ...lzwResult },
            ]);
            setBrotliStats(brotliResult);
            setZstdStats(lzwResult);
            setBrotliDownloadUrl(brotliResult.downloadUrl);
            setZstdDownloadUrl(lzwResult.downloadUrl);
        } else {
            let result;
            // Brotli and ZStandard Algorithm
            // Brotli Compression
            if (algorithm === "brotli") {
                result = await compressWithBrotliLike(file, compressionLevel);
                setBrotliStats({
                    originalSize: result.originalSize,
                    compressedSize: result.compressedSize,
                    compressionRatio: result.compressionRatio,
                    compressionTime: result.compressionTime,
                    memoryUsage: result.memoryUsageBytes || (result.compressedSize + result.originalSize),
                });
                setBrotliDownloadUrl(result.downloadUrl);
                setBrotliPreviewUrl("");
            } else {
                //ZStandard Compression
                result = await compressWithLZW(file, compressionLevel);
                setZstdStats({
                    originalSize: result.originalSize,
                    compressedSize: result.compressedSize,
                    compressionRatio: result.compressionRatio,
                    compressionTime: result.compressionTime,
                    memoryUsage: result.memoryUsageBytes || (result.compressedSize + result.originalSize),
                });
                setZstdDownloadUrl(result.downloadUrl);
                setZstdPreviewUrl("");
            }

            if (file.type.startsWith("image/")) {
            const reader = new FileReader();
            reader.onload = () => {
                if (reader.result) {
                    const dataUrl = reader.result.toString();
                    if (algorithm === "brotli") {
                        setBrotliPreviewUrl(dataUrl);
                        // Do NOT overwrite brotliDownloadUrl with dataUrl
                    } else {
                        setZstdPreviewUrl(dataUrl);
                        // Do NOT overwrite zstdDownloadUrl with dataUrl
                    }
                }
            };
            reader.readAsDataURL(file);
            }
        }
        setCompressionCompleted(true);
        } catch (error) {
        console.error("Compression failed:", error);
        } finally {
        setIsProcessing(false);
        }
    };

    // Decompress
    const handleDecompress = async (algorithm) => {
        setIsProcessing(true);
        try {
        let result;
        let downloadUrl =
            algorithm === "brotli" ? brotliDownloadUrl : zstdDownloadUrl;

        if (!downloadUrl) {
            throw new Error("No compressed file to decompress.");
        }

        const response = await fetch(downloadUrl);
        const blob = await response.blob();

        if (algorithm === "brotli") {
            result = await decompressBrotliLike(blob);
            setBrotliDecompressionStats({ decompressionTime: result.decompressionTime });
            setBrotliDecompressedUrl(result.downloadUrl); // <-- Save the URL
        } else {
            result = await decompressLZW(blob);
            setZstdDecompressionStats({ decompressionTime: result.decompressionTime });
            setZstdDecompressedUrl(result.downloadUrl); // <-- Save the URL
        }
        } catch (error) {
        console.error("Decompression failed:", error);
        } finally {
        setIsProcessing(false);
        }
    };

    // Download Compressed
    const handleDownload = (format, downloadAlgorithm = algorithm) => {
        const downloadFormat = format === "original" ? fileExtension : format;
        const downloadUrl =
        downloadAlgorithm === "brotli" ? brotliDownloadUrl : zstdDownloadUrl;

        if (downloadUrl && downloadUrl !== "#") {
            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = `compressed.${downloadAlgorithm}.${downloadFormat || "bin"}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else {
        console.log(
            `Simulated download for ${downloadAlgorithm} in format ${downloadFormat}`
        );
        }
    };

    // Download Decompressed
    const handleDecompressedDownload = (downloadAlgorithm) => {
        const downloadUrl = 
        downloadAlgorithm === "brotli"
            ? brotliDecompressedUrl
            : zstdDecompressedUrl;

        if (downloadUrl) {
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = `decompressed.${fileExtension || "bin"}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        } else {
        console.log("No decompressed file available yet.");
        }
    };

    // Download logs as JSON
    const handleDownloadLogs = (format = "json") => {
        if (compressionLogs.length === 0) return;

        if (format === "json") {
        const blob = new Blob([JSON.stringify(compressionLogs, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "compression_logs.json";
        link.click();
        URL.revokeObjectURL(url);
        } else {
        // CSV Export
        const header = Object.keys(compressionLogs[0]).join(",") + "\n";
        const rows = compressionLogs
            .map(entry => Object.values(entry).map(v => `"${v}"`).join(","))
            .join("\n");

        const blob = new Blob([header + rows], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "compression_logs.csv";
        link.click();
        URL.revokeObjectURL(url);
        }
    };

    useEffect(() => {
        return () => {
        if (brotliPreviewUrl && !brotliPreviewUrl.startsWith("data:")) {
            URL.revokeObjectURL(brotliPreviewUrl);
        }
        if (zstdPreviewUrl && !zstdPreviewUrl.startsWith("data:")) {
            URL.revokeObjectURL(zstdPreviewUrl);
        }
        };
    }, [brotliPreviewUrl, zstdPreviewUrl]);



    
    return (
        <div className="compresspage-container">
            <header className="header">
                <div className="title-cont">
                    <div className="title">
                        <h1>File Compression App</h1>
                    </div>
                </div>
            </header>
            <div className="cards-div">

                <Card className="card">
                    <CardHeader className="card-header">
                        <CardTitle className="card-title">File Compression</CardTitle>
                        <p className="p">
                        Upload a file to compress using Brotli or Zstandard
                            algorithms
                        </p>
                    </CardHeader>
                    <CardContent className="upload-part">
                        <FileUpload onFileUpload={handleFileUpload}/>
                    </CardContent>
                </Card>

                {file && (
                    <Card className="card">
                        <CardHeader className="card-header">  
                            <CardTitle className="card-title">Compression Settings</CardTitle>
                        </CardHeader>
                        <CardContent className="settings-part">
                            <CompressionSettings
                            compressionLevel={compressionLevel}
                            onCompressionLevelChange={setCompressionLevel}
                            algorithm={algorithm}
                            onAlgorithmChange={setAlgorithm}
                            parallelCompression={parallelCompression}
                            onParallelCompressionChange={setParallelCompression}

                            onCompress={handleCompress}
                            isProcessing={isProcessing}
                            />
                        </CardContent>
                    </Card>
                )}

                {/* {compressionCompleted && (
                    <Card className="results-part">
                        <CardHeader className="card-header">
                            <CardTitle className="card-title">Compression Results</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {(parallelCompression || algorithm === "brotli") && (
                                <CompressionResult
                                originalFile={file || undefined}
                                brotliStats={{
                                    originalSize: brotliStats.originalSize,
                                    compressedSize: brotliStats.compressedSize,
                                    compressionRatio: brotliStats.compressionRatio,
                                    compressionTime: brotliStats.compressionTime,
                                }}
                                isLoading={isProcessing}

                                onDownload={handleDownload}
                                onDecompress={() => handleDecompress("brotli")}

                                hasDecompression={!!brotliDecompressedUrl}
                                compressionLevel={compressionLevel}
                                algorithm="brotli"
                                brotliPreviewUrl={brotliPreviewUrl}
                                brotliDecompressionStats={brotliDecompressionStats}
                                parallelCompression={parallelCompression}
                                compressionLogs={compressionLogs}
                                handleDownloadLogs={handleDownloadLogs}
                                />
                            )}

                            {(parallelCompression || algorithm === "zstd") && (
                                <CompressionResult
                                originalFile={file || undefined}
                                zstdStats={{
                                    originalSize: zstdStats.originalSize,
                                    compressedSize: zstdStats.compressedSize,
                                    compressionRatio: zstdStats.compressionRatio,
                                    compressionTime: zstdStats.compressionTime,
                                }}
                                isLoading={isProcessing}

                                onDownload={handleDownload}
                                onDecompress={() => handleDecompress("zstd")}

                                hasDecompression={!!zstdDecompressedUrl}
                                compressionLevel={compressionLevel}
                                algorithm="zstd"
                                zstdPreviewUrl={zstdPreviewUrl}
                                zstdDecompressionStats={zstdDecompressionStats}
                                parallelCompression={parallelCompression}
                                compressionLogs={compressionLogs}
                                handleDownloadLogs={handleDownloadLogs}
                                />
                            )}
                        </CardContent>
                        

                    </Card>
                )} */}

                {compressionCompleted && (
                    <Card className="results-part">
                        <CardHeader className="card-header">
                            <CardTitle className="card-title">Compression Results</CardTitle>
                        </CardHeader>
                        <CardContent >
                            <CompressionResult
                                originalFile={file || undefined}
                                brotliStats={{
                                originalSize: brotliStats.originalSize,
                                compressedSize: brotliStats.compressedSize,
                                compressionRatio: brotliStats.compressionRatio,
                                compressionTime: brotliStats.compressionTime,
                                memoryUsage: brotliStats.memoryUsage,
                                }}
                                zstdStats={{
                                originalSize: zstdStats.originalSize,
                                compressedSize: zstdStats.compressedSize,
                                compressionRatio: zstdStats.compressionRatio,
                                compressionTime: zstdStats.compressionTime,
                                memoryUsage: zstdStats.memoryUsage,
                                }}
                                isLoading={isProcessing}
                                onDownload={handleDownload}
                                onDecompress={handleDecompress}
                                onDownloadDecompressed={handleDecompressedDownload}
                                hasDecompression={!!brotliDecompressedUrl || !!zstdDecompressedUrl}
                                compressionLevel={compressionLevel}
                                algorithm={algorithm}
                                brotliPreviewUrl={brotliPreviewUrl}
                                brotliDecompressionStats={brotliDecompressionStats}
                                zstdPreviewUrl={zstdPreviewUrl}
                                zstdDecompressionStats={zstdDecompressionStats}
                                parallelCompression={parallelCompression}
                                compressionLogs={compressionLogs}
                                handleDownloadLogs={handleDownloadLogs}
                            />
                        </CardContent>
                    </Card>
                    )}
            </div>
        </div>
    );
};



// const CompressPage = () => {

//     const [compressionLevel, setCompressionLevel] = useState(1);
//     const [algorithm, setAlgorithm] = useState("brotli");
//     const [parallelCompression, setParallelCompression] = useState(false);



//     return (
//         <div className="compresspage-container">
//             <header className="header">
//                 <div className="title-cont">
//                     <div className="title">
//                         <h1>File Compression App</h1>
//                     </div>
//                 </div>
//             </header>
//             <div className="cards-div">

//                 <Card className="card">
//                     <CardHeader className="card-header">
//                         <CardTitle className="card-title">File Compression</CardTitle>
//                         <p className="p">
//                         Upload a file to compress using Brotli or Zstandard
//                             algorithms
//                         </p>
//                     </CardHeader>
//                     <CardContent className="upload-part">
//                         <FileUpload/>
//                     </CardContent>
//                 </Card>

//                 <Card className="card">
//                     <CardHeader className="card-header">  
//                         <CardTitle className="card-title">Compression Settings</CardTitle>
//                     </CardHeader>
//                     <CardContent className="settings-part">
//                         <CompressionSettings
//                         compressionLevel={compressionLevel}
//                         onCompressionLevelChange={setCompressionLevel}
//                         algorithm={algorithm}
//                         onAlgorithmChange={setAlgorithm}
//                         parallelCompression={parallelCompression}
//                         onParallelCompressionChange={setParallelCompression}
//                         />
//                     </CardContent>
                    
//                 </Card>

//                 <Card className="card">
//                     <CardHeader className="card-header">
//                         <CardTitle className="card-title">Compression Results</CardTitle>
//                     </CardHeader>
//                     <CardContent className="results-part">
//                         <CompressionResult/>
//                     </CardContent>
//                 </Card>

//             </div>
            




//         </div>
//     );
// }

export default CompressionUtility;
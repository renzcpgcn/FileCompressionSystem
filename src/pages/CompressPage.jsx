import React from "react";
import { useState, useEffect } from "react";

import "../styles/compresspage.css";
import "../styles/cards.css"

import FileUpload from "../components/FileUpload"
import CompressionSettings from "../components/CompressionSettings"
import CompressionResult from "../components/CompressionResult"

import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "../components/ui/card";
import { ImageUpscaleIcon } from "lucide-react";
// import { compressWithBrotliLike, compressWithLZW } from "../algorithms/compressors";
// import { decompressBrotliLike, decompressLZW } from "../algorithms/decompressors";

import { compressBrotliEnhanced, compressZstdEnhanced } from "../algorithms/compressors";
import { decompressBrotliEnhanced, decompressZstdEnhanced } from "../algorithms/decompressors";

const CompressPage = () => {

    const [file, setFile] = useState(null);
    const [fileExtension, setFileExtension] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [compressionCompleted, setCompressionCompleted] = useState(false);

    const [benchmarkMode, setBenchmarkMode] = useState("quick");
    const [trialCount, setTrialCount] = useState(1);

    // const [compressionLevel, setCompressionLevel] = useState(1); //this is the unified level for both algorithms
    const [algorithm, setAlgorithm] = useState("brotli");
    const [parallelCompression, setParallelCompression] = useState(false);

    const [brotliLevel, setBrotliLevel] = useState(6); // default balanced
    const [zstdLevel, setZstdLevel] = useState(10);   // default balanced

    const [brotliStats, setBrotliStats] = useState({
        originalSize: 0,
        compressedSize: 0,
        compressionRatio: 0,
        compressionTime: 0,
        memoryUsageBytes: 0,
        compressionLevel: 0,
    });
    const [zstdStats, setZstdStats] = useState({
        originalSize: 0,
        compressedSize: 0,
        compressionRatio: 0,
        compressionTime: 0,
        memoryUsageBytes: 0,
        compressionLevel: 0,
    });

    const [brotliDownloadUrl, setBrotliDownloadUrl] = useState("");
    const [zstdDownloadUrl, setZstdDownloadUrl] = useState("");
    const [brotliPreviewUrl, setBrotliPreviewUrl] = useState("");
    const [zstdPreviewUrl, setZstdPreviewUrl] = useState("");
    
    const [brotliDecompressionStats, setBrotliDecompressionStats] = useState({ decompressionTime: 0, decompressedHash: null, hashMatch: null });
    const [zstdDecompressionStats, setZstdDecompressionStats] = useState({ decompressionTime: 0, decompressedHash: null, hashMatch: null });

    const [brotliDecompressedUrl, setBrotliDecompressedUrl] = useState("");
    const [zstdDecompressedUrl, setZstdDecompressedUrl] = useState("");

    const [compressionLogs, setCompressionLogs] = useState([]);

    const [brotliLogs, setBrotliLogs] = useState([]);
    const [zstdLogs, setZstdLogs] = useState([]);

    const allLogs = [];
    const BROTLI_LEVELS = Array.from({ length: 11 }, (_, i) => i + 1); // 1–11
    const ZSTD_LEVELS = Array.from({ length: 22 }, (_, i) => i + 1);   // 1–22


    const handleFileUpload = (uploadedFile) => {
        setFile(uploadedFile);
        setCompressionCompleted(false);
        setBrotliPreviewUrl("");
        setZstdPreviewUrl("");
        const extension = uploadedFile.name.split(".").pop() || "";
        setFileExtension(extension.toLowerCase());
    };

    const runAndLogCompression = async (algo, file, level) => {
        const start = performance.now();
        let result;

        if (algo === "brotli") {
        result = await compressBrotliEnhanced(file, level);
        } else if (algo === "zstd") {
        result = await compressZstdEnhanced(file, level);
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
        decompressionResult = await decompressBrotliEnhanced(compressedBlob);
        } else {
        decompressionResult = await decompressZstdEnhanced(compressedBlob);
        }
        const decEnd = performance.now();
        const decElapsed = decEnd - decStart;

        // ---- Log entry ----
        // const logEntry = {
        // algorithm: algo === "brotli" ? "Brotli" : "Zstandard",
        // inputFile: file.name,
        // compressionLevel: level,
        // originalSize: result.originalSize,
        // compressedSize: result.compressedSize,
        // compressionRatio: result.compressionRatio,
        // compressionTime: elapsed,
        // memoryUsageBytes: result.memoryUsageBytes,
        // decompressionTime: decElapsed,
        // decompressedOutput: decompressionResult.downloadUrl,
        // downloadUrl: result.downloadUrl,
        // hashMatch: decompressionResult.hashMatch,
        // originalHash: result.originalHash,
        // decompressedHash: decompressionResult.decompressedHash,
        // };

        // setCompressionLogs(prev => [...prev, logEntry]);
        // return result;
        return {
            algorithm: algo === "brotli" ? "Brotli" : "Zstandard",
            inputFile: file.name,
            compressionLevel: level,
            originalSize: result.originalSize,
            compressedSize: result.compressedSize,
            compressionRatio: result.compressionRatio,
            compressionTime: elapsed,
            memoryUsageBytes: result.memoryUsageBytes,
            decompressionTime: decElapsed,
            decompressedOutput: decompressionResult.downloadUrl,
            downloadUrl: result.downloadUrl,
            hashMatch: decompressionResult.hashMatch,
            originalHash: result.originalHash,
            decompressedHash: decompressionResult.decompressedHash,
        };
    };

    const updateLogsWithDecompression = async () => {
    const updatedLogs = await Promise.all(
        compressionLogs.map(async (log) => {
        try {
            const response = await fetch(log.downloadUrl);
            const blob = await response.blob();

            const decStart = performance.now();
            let decompressionResult;

            if (log.algorithm === "Brotli") {
            decompressionResult = await decompressBrotliEnhanced(blob, log.originalHash);
            } else {
            decompressionResult = await decompressZstdEnhanced(blob, log.originalHash);
            }
            const decEnd = performance.now();
            const decElapsed = decEnd - decStart;

            return {
            ...log,
            decompressionTime: decElapsed,
            hashMatch: decompressionResult.hashMatch,
            decompressedHash: decompressionResult.decompressedHash,
            decompressedOutput: decompressionResult.downloadUrl,
            };
        } catch (error) {
            console.error(`Decompression failed for ${log.algorithm} level ${log.compressionLevel}:`, error);
            return log;
        }
        })
    );

    setCompressionLogs(updatedLogs);
    };




    const handleCompress = async () => {
        // if(!file) {
        //     console.log("No file selected for compression.")
        // }

        setIsProcessing(true);
        setCompressionCompleted(false);
        console.log("bleh");


        try {
            // if (parallelCompression) {
            //     const [brotliResult, zstdResult] = await Promise.all([
            //         compressBrotliEnhanced(file, brotliLevel),
            //         compressZstdEnhanced(file, zstdLevel)
            //     ]);

            //     setCompressionLogs([
            //         { algorithm: "Brotli", compressionLevel: brotliLevel, ...brotliResult },
            //         { algorithm: "Zstandard", compressionLevel: zstdLevel, ...zstdResult}
            //     ]);
            //     setBrotliStats({ ...brotliResult, compressionLevel: brotliLevel });
            //     setZstdStats({ ...zstdResult, compressionLevel: zstdLevel });
            //     setBrotliDownloadUrl(brotliResult.downloadUrl);
            //     setZstdDownloadUrl(zstdResult.downloadUrl);
                
            // }
            if (parallelCompression) {
                const allLogs = [];
                const trials = benchmarkMode === "benchmark" ? trialCount : 1;


                // const [brotliResult, zstdResult] = await Promise.all([
                //     compressBrotliEnhanced(file, brotliLevel),
                //     compressZstdEnhanced(file, zstdLevel)
                // ]);
                // setBrotliStats({ ...brotliResult, compressionLevel: brotliLevel });
                // setZstdStats({ ...zstdResult, compressionLevel: zstdLevel });
                // setBrotliDownloadUrl(brotliResult.downloadUrl);
                // setZstdDownloadUrl(zstdResult.downloadUrl);

                const brotliLog = await runAndLogCompression("brotli", file, brotliLevel);
                const zstdLog = await runAndLogCompression("zstd", file, zstdLevel);

                setBrotliStats({ ...brotliLog });
                setZstdStats({ ...zstdLog });
                setBrotliDownloadUrl(brotliLog.downloadUrl);
                setZstdDownloadUrl(zstdLog.downloadUrl);

                for (let t = 0; t < trials; t++) {
                    for (const level of BROTLI_LEVELS) {
                        const result = await runAndLogCompression("brotli", file, level);
                        allLogs.push({ ...result, trial: t + 1 });
                    }
                    for (const level of ZSTD_LEVELS) {
                        const result = await runAndLogCompression("zstd", file, level);
                        allLogs.push({ ...result, trial: t + 1 });
                    }
                }

                // v1
                // for (const level of BROTLI_LEVELS) {
                //     const result = await runAndLogCompression("brotli", file, level);
                //     allLogs.push(result);
                // }

                // for (const level of ZSTD_LEVELS) {
                //     const result = await runAndLogCompression("zstd", file, level);
                //     allLogs.push(result);
                // }

                // setCompressionLogs([...allLogs]);
                // setCompressionCompleted(true);
                // allLogs.unshift(brotliLog, zstdLog);
                setCompressionLogs(allLogs);
                return;
            }
            
            else {
                let result;
                
                //Brotli and Zstandard
                if (algorithm === "brotli") {
                    result = await compressBrotliEnhanced(file, brotliLevel);
                    setBrotliStats({
                        originalSize: result.originalSize,
                        compressedSize: result.compressedSize,
                        compressionRatio: result.compressionRatio,
                        compressionTime: result.compressionTime,
                        memoryUsageBytes: result.memoryUsageBytes,
                        originalHash: result.originalHash,
                        hashMatch: result.hashMatch,
                        compressionLevel: brotliLevel
                    });
                    setBrotliDownloadUrl(result.downloadUrl);
                    setBrotliPreviewUrl("");
                } else {
                    result = await compressZstdEnhanced(file, zstdLevel);
                    setZstdStats({
                        originalSize: result.originalSize,
                        compressedSize: result.compressedSize,
                        compressionRatio: result.compressionRatio,
                        compressionTime: result.compressionTime,
                        memoryUsageBytes: result.memoryUsageBytes,
                        originalHash: result.originalHash,
                        hashMatch: result.hashMatch,
                        compressionLevel: zstdLevel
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
                                // setBrotliDownloadUrl(dataUrl);
                                setBrotliPreviewUrl(dataUrl)
                            } else {
                                // setZstdDownloadUrl(dataUrl);
                                setZstdPreviewUrl(dataUrl)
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

    const handleDecompress = async (algorithm) => {
        setIsProcessing(true);
        try {
            let result;
            let downloadUrl = algorithm === "brotli" ? brotliDownloadUrl : zstdDownloadUrl;
            let originalHash = algorithm === "brotli" ? brotliStats.originalHash : zstdStats.originalHash;

            if (!downloadUrl) {
                throw new Error("No Compressed file to decompress.");
            }

            const response = await fetch(downloadUrl);
            const blob = await response.blob();

            if (algorithm === "brotli") {
                result = await decompressBrotliEnhanced(blob, originalHash);
                setBrotliDecompressionStats({ decompressionTime: result.decompressionTime,
                    decompressedHash: result.decompressedHash,
                    hashMatch: result.hashMatch,
                 });
                setBrotliDecompressedUrl(result.downloadUrl); // <-- Save the URL
            } else {
                result = await decompressZstdEnhanced(blob, originalHash);
                setZstdDecompressionStats({ decompressionTime: result.decompressionTime,
                    decompressedHash: result.decompressedHash,
                    hashMatch: result.hashMatch,
                 });
                setZstdDecompressedUrl(result.downloadUrl); // <-- Save the URL
                
            }
        } catch (error) {
            console.error("Decompression failed:", error);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDownload = (format, downloadAlgorithm = algorithm) => {
        const downloadFormat = format === "original" ? fileExtension : format;
        const downloadUrl = downloadAlgorithm === "brotli" ? brotliDownloadUrl : zstdDownloadUrl;
        
        if (downloadUrl && downloadUrl !== "#") {
            window.open(downloadUrl, "_blank");
        } else {
            console.log(
                `Simulated download for ${downloadAlgorithm} in format ${downloadFormat}`
            );
        }
    };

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
                        <h1>File Compression System</h1>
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

                {file && (<Card className="card">
                    <CardHeader className="card-header">  
                        <CardTitle className="card-title">Compression Settings</CardTitle>
                        <select className="test-mode-select" value={benchmarkMode} onChange={(e) => setBenchmarkMode(e.target.value)}>
                            <option value="quick">Quick Test (1 Trial)</option>
                            <option value="benchmark">Multiple Compression Mode (Set No. of Trials)</option>
                        </select>

                        {benchmarkMode === "benchmark" && (
                            <div style={{ marginTop: "10px" }}>
                                <label style={{ marginRight: "8px", color: "black" }}>Number of Trials:</label>
                                <input
                                type="number"
                                min={1}
                                max={100}
                                value={trialCount}
                                onChange={(e) => setTrialCount(Number(e.target.value))}
                                style={{ width: "60px", padding: "4px", marginBottom: "4px", fontWeight: "bold" }}
                                />
                            </div>
                        )}
                    </CardHeader>
                    <CardContent className="settings-part">
                        <CompressionSettings
                        algorithm={algorithm}
                        onAlgorithmChange={setAlgorithm}
                        // compressionLevel={compressionLevel}
                        // onCompressionLevelChange={setCompressionLevel}
                        brotliLevel={brotliLevel}
                        zstdLevel={zstdLevel}
                        onBrotliLevelChange={setBrotliLevel}
                        onZstdLevelChange={setZstdLevel}
                        parallelCompression={parallelCompression}
                        onParallelCompressionChange={setParallelCompression}

                        onCompress={handleCompress}
                        isProcessing={isProcessing}
                        />
                    </CardContent>
                </Card>
                )}

                <Card className="card">
                    <CardHeader className="card-header">
                        <CardTitle className="card-title">Compression Results</CardTitle>
                    </CardHeader>
                    <CardContent className="results-part">
                        <CompressionResult 
                        benchmarkMode={benchmarkMode}
                        originalFile={file}
                        brotliStats={{
                            originalSize: brotliStats.originalSize,
                            compressedSize: brotliStats.compressedSize,
                            compressionRatio: brotliStats.compressionRatio,
                            compressionTime: brotliStats.compressionTime,
                            memoryUsageBytes: brotliStats.memoryUsageBytes,
                            compressionLevel: brotliLevel,
                        }}
                        zstdStats={{
                            originalSize: zstdStats.originalSize,
                            compressedSize: zstdStats.compressedSize,
                            compressionRatio: zstdStats.compressionRatio,
                            compressionTime: zstdStats.compressionTime,
                            memoryUsageBytes: zstdStats.memoryUsageBytes,
                            compressionLevel: zstdLevel,
                        }}
                        isLoading={isProcessing}
                        onDownload={handleDownload}
                        onDecompress={handleDecompress}
                        onDownloadDecompressed={handleDecompressedDownload}
                        hasDecompression={!!brotliDecompressedUrl || !!zstdDecompressedUrl}
                        // compressionLevel={compressionLevel}
                        brotliLevel={brotliLevel}
                        zstdLevel={zstdLevel}   
                        algorithm={algorithm}
                        brotliPreviewUrl={brotliPreviewUrl}
                        brotliDecompressionStats={brotliDecompressionStats}
                        zstdPreviewUrl={zstdPreviewUrl}
                        zstdDecompressionStats={zstdDecompressionStats}
                        parallelCompression={parallelCompression}
                        compressionLogs={compressionLogs}
                        handleDownloadLogs={handleDownloadLogs}
                        updateLogsWithDecompression={updateLogsWithDecompression}
                        />
                    </CardContent>
                </Card>

            </div>
            




        </div>
    );
}

export default CompressPage;
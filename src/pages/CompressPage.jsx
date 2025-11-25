import React from "react";
import { useState, useEffect, useMemo, useRef } from "react";

import "../styles/compresspage.css";
import "../styles/cards.css"

import FileUpload from "../components/FileUpload"
import CompressionSettings from "../components/CompressionSettings"
import CompressionResult from "../components/CompressionResult"

import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "../components/ui/card";
import { ImageUpscaleIcon } from "lucide-react";

// Import charting library
import {
    BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart
} from "recharts";

import { compressBrotli, compressZstd } from "../algorithm/compressors";
import { decompressBrotli, decompressZstd } from "../algorithm/decompressors";

const CompressPage = () => {

    useEffect(() => {
    if (Notification.permission !== "granted") {
        Notification.requestPermission();
    }
    }, []);

    
    // Use array of files instead of single `file`
    const [files, setFiles] = useState([]);
    const [fileExtension, setFileExtension] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [compressionCompleted, setCompressionCompleted] = useState(false);
    const [benchmarkMode, setBenchmarkMode] = useState("quick");
    const [trialCount, setTrialCount] = useState(1);
    const [algorithm, setAlgorithm] = useState("brotli");
    const [parallelCompression, setParallelCompression] = useState(false);
    const [brotliLevel, setBrotliLevel] = useState(1); 
    const [zstdLevel, setZstdLevel] = useState(1); 

    const [brotliStats, setBrotliStats] = useState({
        originalSize: 0,
        compressedSize: 0,
        compressionRatio: 0,
        compressionTime: 0,
        compressionSpeed: 0,
        memoryUsageBytes: 0,
        compressionLevel: 0,
    });
    const [zstdStats, setZstdStats] = useState({
        originalSize: 0,
        compressedSize: 0,
        compressionRatio: 0,
        compressionTime: 0,
        compressionSpeed: 0,
        memoryUsageBytes: 0,
        compressionLevel: 0,
    });

    const [brotliDownloadUrl, setBrotliDownloadUrl] = useState("");
    const [zstdDownloadUrl, setZstdDownloadUrl] = useState("");
    const [brotliPreviewUrl, setBrotliPreviewUrl] = useState("");
    const [zstdPreviewUrl, setZstdPreviewUrl] = useState("");
    
    const [brotliDecompressionStats, setBrotliDecompressionStats] = useState({ decompressionTime: 0, decompressionSpeed: 0, decompressedHash: null, hashMatch: null, matchPercentage: null });
    const [zstdDecompressionStats, setZstdDecompressionStats] = useState({ decompressionTime: 0, decompressionSpeed: 0, decompressedHash: null, hashMatch: null, matchPercentage: null });

    const [brotliDecompressedUrl, setBrotliDecompressedUrl] = useState("");
    const [zstdDecompressedUrl, setZstdDecompressedUrl] = useState("");

    const [compressionLogs, setCompressionLogs] = useState([]);
    // New: summary state (one-line-per-file-per-algorithm averages) and UI tab flag
    const [summaryData, setSummaryData] = useState({}); // per-file, all levels
    const [levelFocusedSummary, setLevelFocusedSummary] = useState({}); // per-file, lowest/medium/highest
    const [fileTypeSummary, setFileTypeSummary] = useState({}); // NEW: per-file-type, all levels
    const [showSummaryCard, setShowSummaryCard] = useState(false);
    const [showLevelFocusedSummary, setShowLevelFocusedSummary] = useState(false);
    const [showFileTypeSummary, setShowFileTypeSummary] = useState(false); // NEW toggle

    const allLogs = [];
    const BROTLI_LEVELS = Array.from({ length: 11 }, (_, i) => i + 1); // 1–11
    const ZSTD_LEVELS = Array.from({ length: 22 }, (_, i) => i + 1);   // 1–22


    // Helper: safe numeric average
    const avg = (arr, key) => {
        const vals = arr.map(x => Number(x?.[key])).filter(v => Number.isFinite(v));
        if (vals.length === 0) return null;
        return vals.reduce((a,b)=>a+b,0)/vals.length;
    };

    // Utility: extract file extension / type from filename
    const getFileType = (fileName) => {
        if (!fileName) return "unknown";
        const ext = fileName.split(".").pop()?.toLowerCase() || "unknown";
        return ext;
    };

    // Utility: compute compression quality score
    // Formula: (((1 - compressionRatio) * 100) + compressionSpeed + decompressionSpeed + (100 / memoryUsageBytes)) / 4
    const computeCompressionQuality = (compressionRatio, compressionSpeed, decompressionSpeed, memoryUsageBytes) => {
        if (!Number.isFinite(compressionRatio) || !Number.isFinite(compressionSpeed) || !Number.isFinite(decompressionSpeed) || !Number.isFinite(memoryUsageBytes) || memoryUsageBytes === 0) {
            return null;
        }
        const ratioScore = (1 - compressionRatio) * 100;
        const speedScore = (compressionSpeed + decompressionSpeed) / 2;
        const memoryScore = 100 / memoryUsageBytes;
        const qualityScore = (ratioScore + speedScore + memoryScore) / 3; // adjusted denominator
        return qualityScore;
    };

    // EXISTING: Build summary from compressionLogs (all levels averaged)
    const computeSummaryFromLogs = (logs) => {
        if (!logs || logs.length === 0) return {};

        const grouped = {};
        logs.forEach(e => {
            const file = e.inputFile || "unknown";
            const alg = e.algorithm || "Unknown";
            const level = String(e.compressionLevel ?? "0");
            grouped[file] ??= {};
            grouped[file][alg] ??= {};
            grouped[file][alg][level] ??= [];
            grouped[file][alg][level].push(e);
        });

        const summary = {};
        Object.keys(grouped).forEach(file => {
            summary[file] = {};
            Object.keys(grouped[file]).forEach(alg => {
                const levels = grouped[file][alg];
                const perLevelAverages = [];

                Object.keys(levels).forEach(level => {
                    const entries = levels[level];
                    const levelAvg = {
                        compressionRatio: avg(entries, "compressionRatio"),
                        compressionSpeed: avg(entries, "compressionSpeed"),
                        decompressionSpeed: avg(entries, "decompressionSpeed"),
                        memoryUsageBytes: avg(entries, "memoryUsageBytes"),
                        matchPercentage: avg(entries, "matchPercentage"),
                        trialsSeen: (() => {
                            const trials = entries.map(x => x.trial).filter(t => Number.isFinite(t));
                            return trials.length ? (new Set(trials)).size : (entries.some(e => e.trial) ? entries.length : 0);
                        })()
                    };
                    perLevelAverages.push(levelAvg);
                });

                const finalAvg = {
                    compressionRatio: avg(perLevelAverages, "compressionRatio"),
                    compressionSpeed: avg(perLevelAverages, "compressionSpeed"),
                    decompressionSpeed: avg(perLevelAverages, "decompressionSpeed"),
                    memoryUsageBytes: avg(perLevelAverages, "memoryUsageBytes"),
                    matchPercentage: avg(perLevelAverages, "matchPercentage"),
                    trialsPerformed: perLevelAverages.length ? Math.max(...perLevelAverages.map(p => Number(p.trialsSeen || 0))) : 0,
                    levelsConsidered: perLevelAverages.length
                };

                finalAvg.compressionQuality = computeCompressionQuality(
                    finalAvg.compressionRatio,
                    finalAvg.compressionSpeed,
                    finalAvg.decompressionSpeed,
                    finalAvg.memoryUsageBytes
                );

                summary[file][alg] = finalAvg;
            });
        });

        return summary;
    };

    // NEW: Build file-type summary (group by file extension/type)
    const computeFileTypeSummary = (logs) => {
        if (!logs || logs.length === 0) return {};

        const grouped = {}; // grouped[fileType][algorithm][level] = [entries]
        logs.forEach(e => {
            const fileType = getFileType(e.inputFile);
            const alg = e.algorithm || "Unknown";
            const level = String(e.compressionLevel ?? "0");
            grouped[fileType] ??= {};
            grouped[fileType][alg] ??= {};
            grouped[fileType][alg][level] ??= [];
            grouped[fileType][alg][level].push(e);
        });

        const summary = {}; // fileType -> algorithm -> aggregated metrics
        Object.keys(grouped).forEach(fileType => {
            summary[fileType] = {};
            Object.keys(grouped[fileType]).forEach(alg => {
                const levels = grouped[fileType][alg];
                const perLevelAverages = [];

                Object.keys(levels).forEach(level => {
                    const entries = levels[level];
                    const levelAvg = {
                        compressionRatio: avg(entries, "compressionRatio"),
                        compressionSpeed: avg(entries, "compressionSpeed"),
                        decompressionSpeed: avg(entries, "decompressionSpeed"),
                        memoryUsageBytes: avg(entries, "memoryUsageBytes"),
                        matchPercentage: avg(entries, "matchPercentage"),
                        trialsSeen: (() => {
                            const trials = entries.map(x => x.trial).filter(t => Number.isFinite(t));
                            return trials.length ? (new Set(trials)).size : (entries.some(e => e.trial) ? entries.length : 0);
                        })()
                    };
                    perLevelAverages.push(levelAvg);
                });

                const finalAvg = {
                    compressionRatio: avg(perLevelAverages, "compressionRatio"),
                    compressionSpeed: avg(perLevelAverages, "compressionSpeed"),
                    decompressionSpeed: avg(perLevelAverages, "decompressionSpeed"),
                    memoryUsageBytes: avg(perLevelAverages, "memoryUsageBytes"),
                    matchPercentage: avg(perLevelAverages, "matchPercentage"),
                    trialsPerformed: perLevelAverages.length ? Math.max(...perLevelAverages.map(p => Number(p.trialsSeen || 0))) : 0,
                    levelsConsidered: perLevelAverages.length
                };

                // Compute compression quality score
                finalAvg.compressionQuality = computeCompressionQuality(
                    finalAvg.compressionRatio,
                    finalAvg.compressionSpeed,
                    finalAvg.decompressionSpeed,
                    finalAvg.memoryUsageBytes
                );

                summary[fileType][alg] = finalAvg;
            });
        });

        return summary;
    };

    // EXISTING: Build level-focused summary (lowest, medium, highest)
    const computeLevelFocusedSummary = (logs) => {
        if (!logs || logs.length === 0) return {};

        const grouped = {};
        logs.forEach(e => {
            const file = e.inputFile || "unknown";
            const alg = e.algorithm || "Unknown";
            const level = Number(e.compressionLevel ?? 0);
            grouped[file] ??= {};
            grouped[file][alg] ??= {};
            grouped[file][alg][level] ??= [];
            grouped[file][alg][level].push(e);
        });

        const summary = {};
        Object.keys(grouped).forEach(file => {
            summary[file] = {};
            Object.keys(grouped[file]).forEach(alg => {
                const levelEntries = grouped[file][alg];
                const allLevels = Object.keys(levelEntries).map(Number).sort((a, b) => a - b);

                if (allLevels.length === 0) return;

                const minLevel = allLevels[0];
                const maxLevel = allLevels[allLevels.length - 1];
                const mediumIdx = Math.floor(allLevels.length / 2);
                const mediumLevel = allLevels[mediumIdx];

                const getMetrics = (level) => {
                    const entries = levelEntries[level] || [];
                    return {
                        level,
                        compressionRatio: avg(entries, "compressionRatio"),
                        compressionSpeed: avg(entries, "compressionSpeed"),
                        decompressionSpeed: avg(entries, "decompressionSpeed"),
                        memoryUsageBytes: avg(entries, "memoryUsageBytes"),
                        matchPercentage: avg(entries, "matchPercentage"),
                        trialsPerformed: (() => {
                            const trials = entries.map(x => x.trial).filter(t => Number.isFinite(t));
                            return trials.length ? (new Set(trials)).size : (entries.some(e => e.trial) ? entries.length : 0);
                        })()
                    };
                };

                summary[file][alg] = {
                    lowest: getMetrics(minLevel),
                    medium: getMetrics(mediumLevel),
                    highest: getMetrics(maxLevel)
                };
            });
        });

        return summary;
    };

    // Recompute all summaries whenever logs change
    useEffect(() => {
        const s = computeSummaryFromLogs(compressionLogs);
        setSummaryData(s);

        const lfs = computeLevelFocusedSummary(compressionLogs);
        setLevelFocusedSummary(lfs);

        const fts = computeFileTypeSummary(compressionLogs);
        setFileTypeSummary(fts);
    }, [compressionLogs]);

    // Export summaries
    const exportSummaryJSON = () => {
        const blob = new Blob([JSON.stringify(summaryData, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `summary_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const exportSummaryCSV = () => {
        const rows = [
            ["file","algorithm","levelsConsidered","trialsPerformed","avgCompressionRatio","avgCompressionSpeed_MBps","avgDecompressionSpeed_MBps","avgMemoryUsage_Bytes","avgMatchPercent","compressionQualityScore"]
        ];
        Object.keys(summaryData).forEach(file => {
            Object.keys(summaryData[file] || {}).forEach(alg => {
                const s = summaryData[file][alg] || {};
                rows.push([
                    file, alg,
                    s.levelsConsidered ?? 0,
                    s.trialsPerformed ?? 0,
                    s.compressionRatio != null ? s.compressionRatio : "",
                    s.compressionSpeed != null ? s.compressionSpeed : "",
                    s.decompressionSpeed != null ? s.decompressionSpeed : "",
                    s.memoryUsageBytes != null ? s.memoryUsageBytes : "",
                    s.matchPercentage != null ? s.matchPercentage : "",
                    s.compressionQuality != null ? s.compressionQuality : ""
                ]);
            });
        });
        const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `summary_${Date.now()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const exportLevelFocusedJSON = () => {
        const blob = new Blob([JSON.stringify(levelFocusedSummary, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `level_focused_summary_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const exportLevelFocusedCSV = () => {
        const rows = [
            ["file","algorithm","category","level","compressionRatio","compressionSpeed_MBps","decompressionSpeed_MBps","memoryUsage_Bytes","matchPercent","trialsPerformed"]
        ];
        Object.keys(levelFocusedSummary).forEach(file => {
            Object.keys(levelFocusedSummary[file] || {}).forEach(alg => {
                const cats = levelFocusedSummary[file][alg] || {};
                ["lowest", "medium", "highest"].forEach(cat => {
                    const m = cats[cat];
                    if (m) {
                        rows.push([
                            file, alg, cat, m.level ?? "",
                            m.compressionRatio != null ? m.compressionRatio : "",
                            m.compressionSpeed != null ? m.compressionSpeed : "",
                            m.decompressionSpeed != null ? m.decompressionSpeed : "",
                            m.memoryUsageBytes != null ? m.memoryUsageBytes : "",
                            m.matchPercentage != null ? m.matchPercentage : "",
                            m.trialsPerformed ?? 0
                        ]);
                    }
                });
            });
        });
        const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `level_focused_summary_${Date.now()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const exportFileTypeSummaryJSON = () => {
        const blob = new Blob([JSON.stringify(fileTypeSummary, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `file_type_summary_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const exportFileTypeSummaryCSV = () => {
        const rows = [
            ["fileType","algorithm","levelsConsidered","trialsPerformed","avgCompressionRatio","avgCompressionSpeed_MBps","avgDecompressionSpeed_MBps","avgMemoryUsage_Bytes","avgMatchPercent","compressionQualityScore"]
        ];
        Object.keys(fileTypeSummary).forEach(fileType => {
            Object.keys(fileTypeSummary[fileType] || {}).forEach(alg => {
                const s = fileTypeSummary[fileType][alg] || {};
                rows.push([
                    fileType,
                    alg,
                    s.levelsConsidered ?? 0,
                    s.trialsPerformed ?? 0,
                    s.compressionRatio != null ? s.compressionRatio : "",
                    s.compressionSpeed != null ? s.compressionSpeed : "",
                    s.decompressionSpeed != null ? s.decompressionSpeed : "",
                    s.memoryUsageBytes != null ? s.memoryUsageBytes : "",
                    s.matchPercentage != null ? s.matchPercentage : "",
                    s.compressionQuality != null ? s.compressionQuality : ""
                ]);
            });
        });
        const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `file_type_summary_${Date.now()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const [brotliDecompressedUrlState, setBrotliDecompressedUrlState] = useState("");
    const [zstdDecompressedUrlState, setZstdDecompressedUrlState] = useState("");

    // Accept array of files (from FileUpload). Keep it flexible for single file too.
    const handleFileUpload = (uploaded) => {
        let uploadedFiles = [];
        if (!uploaded) return;
        if (Array.isArray(uploaded)) {
            uploadedFiles = uploaded;
        } else if (uploaded instanceof File) {
            uploadedFiles = [uploaded];
        } else if (uploaded && uploaded.length) {
            uploadedFiles = Array.from(uploaded);
        }

        if (uploadedFiles.length === 0) return;

        setFiles(uploadedFiles);
        setCompressionCompleted(false);
        setBrotliPreviewUrl("");
        setZstdPreviewUrl("");
        const extension = uploadedFiles[0].name.split(".").pop() || "";
        setFileExtension(extension.toLowerCase());
    };

    const runAndLogCompression = async (algo, file, level) => {
        const start = performance.now();
        let result;

        if (algo === "brotli") {
        result = await compressBrotli(file, level);
        } else if (algo === "zstd") {
        result = await compressZstd(file, level);
        } else {
        throw new Error("Unknown algorithm: " + algo);
        }

        const end = performance.now();
        const elapsed = end - start;

        // Memory usage
        const memoryUsage = (result.compressedSize / 1024).toFixed(2) + " KB";


        return {
            algorithm: algo === "brotli" ? "Brotli" : "Zstandard",
            inputFile: file.name,
            compressionLevel: level,
            originalSize: result.originalSize,
            compressedSize: result.compressedSize,
            compressionRatio: result.compressionRatio,
            compressionTime: result.compressionTime,
            compressionSpeed: result.compressionSpeed,
            memoryUsageBytes: result.memoryUsageBytes,
            downloadUrl: result.downloadUrl,
            originalHash: result.originalHash,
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

            // find corresponding original file by name
            const originalFile = files.find(f => f.name === log.inputFile);
            const originalBuffer = originalFile ? await originalFile.arrayBuffer() : new ArrayBuffer(0);

            if (log.algorithm === "Brotli") {
            decompressionResult = await decompressBrotli(blob, originalBuffer);
            } else {
            decompressionResult = await decompressZstd(blob, originalBuffer);
            }
            const decEnd = performance.now();
            const decElapsed = decEnd - decStart;

            return {
            ...log,
            decompressionTime: decompressionResult.decompressionTime,
            decompressionSpeed: decompressionResult.decompressionSpeed,
            hashMatch: decompressionResult.hashMatch,
            matchPercentage: decompressionResult.matchPercentage,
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
        if (!files || files.length === 0) return;
        setIsProcessing(true);

        if (Notification.permission === "granted") {
        new Notification("Compression started", {
            body: "Your files are being compressed. Please wait...",
            icon: "/icon.png" 
        });
        }

        setCompressionCompleted(false);

        try {
            const allResults = [];

            const trials = benchmarkMode === "benchmark" ? trialCount : 1;

            // If parallelCompression, we still iterate per-file but allow generating logs for each file
            if (parallelCompression) {
                for (const fileItem of files) {
                    // quick initial logs for chosen levels
                    const brotliLog = await runAndLogCompression("brotli", fileItem, brotliLevel);
                    const zstdLog = await runAndLogCompression("zstd", fileItem, zstdLevel);
                    allResults.push(brotliLog, zstdLog);

                    // if benchmarking, run many levels/trials per file
                    for (let t = 0; t < trials; t++) {
                        for (const level of BROTLI_LEVELS) {
                            const result = await runAndLogCompression("brotli", fileItem, level);
                            allResults.push({ ...result, trial: t + 1 });
                        }
                        for (const level of ZSTD_LEVELS) {
                            const result = await runAndLogCompression("zstd", fileItem, level);
                            allResults.push({ ...result, trial: t + 1 });
                        }
                    }
                }

                setCompressionLogs(allResults);
                setCompressionCompleted(true);
                return;
            }

            // Non-parallel: run chosen algorithm(s) for each file sequentially
            for (const fileItem of files) {
                if (algorithm === "brotli") {
                    const result = await runAndLogCompression("brotli", fileItem, brotliLevel);
                    allResults.push(result);

                    // update last brotliStats/downloadUrl for UI convenience (keeps previous behavior)
                    setBrotliStats({
                        originalSize: result.originalSize,
                        compressedSize: result.compressedSize,
                        compressionRatio: result.compressionRatio,
                        compressionTime: result.compressionTime,
                        compressionSpeed: result.compressionSpeed,
                        memoryUsageBytes: result.memoryUsageBytes,
                        originalHash: result.originalHash,
                        hashMatch: result.hashMatch,
                        compressionLevel: brotliLevel
                    });
                    setBrotliDownloadUrl(result.downloadUrl);
                } else {
                    const result = await runAndLogCompression("zstd", fileItem, zstdLevel);
                    allResults.push(result);

                    setZstdStats({
                        originalSize: result.originalSize,
                        compressedSize: result.compressedSize,
                        compressionRatio: result.compressionRatio,
                        compressionTime: result.compressionTime,
                        compressionSpeed: result.compressionSpeed,
                        memoryUsageBytes: result.memoryUsageBytes,
                        originalHash: result.originalHash,
                        hashMatch: result.hashMatch,
                        compressionLevel: zstdLevel
                    });
                    setZstdDownloadUrl(result.downloadUrl);
                }

                // skip per-file previews to avoid complexity (previews were single-file)
            }

            setCompressionLogs(allResults);
            setCompressionCompleted(true);
        } catch (error) {
            console.error("Compression failed:", error);
        } finally {
            setIsProcessing(false);
            if (Notification.permission === "granted") {
                new Notification("Compression complete", {
                    body: "Your files have been compressed.",
                    icon: "/icon.png"
                });
            }
        }
    };

    const handleDecompress = async (algorithm) => {
        if (!files || files.length === 0) return;
        startProcessing();
        try {
            let result;
            let downloadUrl = algorithm === "brotli" ? brotliDownloadUrl : zstdDownloadUrl;

            if (!downloadUrl) throw new Error("No Compressed file to decompress.");

            const response = await fetch(downloadUrl);
            const blob = await response.blob();

            // use first uploaded file as reference when validating decompression
            const originalBuffer = await (files[0] ? files[0].arrayBuffer() : new ArrayBuffer(0));

            if (algorithm === "brotli") {
                result = await decompressBrotli(blob, originalBuffer);
                setBrotliDecompressionStats({ 
                    decompressionTime: result.decompressionTime,
                    decompressionSpeed: result.decompressionSpeed,
                    decompressedHash: result.decompressedHash,
                    hashMatch: result.hashMatch,
                    matchPercentage: result.matchPercentage,
                 });
                setBrotliDecompressedUrl(result.downloadUrl);
            } else {
                result = await decompressZstd(blob, originalBuffer);
                setZstdDecompressionStats({ 
                    decompressionTime: result.decompressionTime,
                    decompressionSpeed: result.decompressionSpeed,
                    decompressedHash: result.decompressedHash,
                    hashMatch: result.hashMatch,
                    matchPercentage: result.matchPercentage,
                 });
                setZstdDecompressedUrl(result.downloadUrl); 
            }
        } catch (error) {
            if ((abortControllerRef.current?.signal?.aborted)) {
                console.warn("Decompression aborted by user.");
            } else {
                console.error("Decompression failed:", error);
            }
        } finally {
            stopProcessing();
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
        const baseName = files[0]?.name ? files[0].name.replace(/\.[^/.]+$/, "") : "compressed";
        if (compressionLogs.length === 0) return;

        if (format === "json") {
            const adjustedLogs = compressionLogs.map(entry => ({
                ...entry,
                compressionSpeed: entry.compressionSpeed?.toFixed(2),
                decompressionSpeed: entry.decompressionSpeed?.toFixed(2),
            }));
            const blob = new Blob([JSON.stringify(adjustedLogs, null, 2)], {
                type: "application/json",
            });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${baseName}_logs.json`;
            link.click();
            URL.revokeObjectURL(url);
        } else {
            // CSV Export
            const header = Object.keys(compressionLogs[0]).join(",") + "\n";

            const rows = compressionLogs.map(entry => {
                const adjusted = {
                    ...entry,
                    compressionSpeed: entry.compressionSpeed?.toFixed(2),
                    decompressionSpeed: entry.decompressionSpeed?.toFixed(2),
                };
                return Object.values(adjusted).map(v => `"${v}"`).join(",");
            }).join("\n");

            const blob = new Blob([header + rows], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${baseName}_logs.csv`;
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
                        <h1>Data Compression System</h1>
                    </div>
                </div>
            </header>
            <div className="cards-div">

                <Card className="card">
                    <CardHeader className="card-header">
                        <CardTitle className="card-title">Data Compression</CardTitle>
                        <p className="p">
                        Upload files to compress using Brotli or Zstandard
                            algorithms
                        </p>
                    </CardHeader>
                    <CardContent className="upload-part">
                        <FileUpload onFileUpload={handleFileUpload}/>
                    </CardContent>
                </Card>

                {/* Show compression settings when there are uploaded files */}
                {files && files.length > 0 && (<Card className="card">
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
                        brotliLevel={brotliLevel}
                        zstdLevel={zstdLevel}
                        onBrotliLevelChange={setBrotliLevel}
                        onZstdLevelChange={setZstdLevel}
                        parallelCompression={parallelCompression}
                        onParallelCompressionChange={setParallelCompression}

                        onCompress={handleCompress}
                        isProcessing={isProcessing}

                        benchmarkMode={benchmarkMode}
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
                        originalFile={files[0] || null}
                        brotliStats={{
                            originalSize: brotliStats.originalSize,
                            compressedSize: brotliStats.compressedSize,
                            compressionRatio: brotliStats.compressionRatio,
                            compressionSpeed: brotliStats.compressionSpeed,
                            memoryUsageBytes: brotliStats.memoryUsageBytes,
                            compressionLevel: brotliLevel,
                        }}
                        zstdStats={{
                            originalSize: zstdStats.originalSize,
                            compressedSize: zstdStats.compressedSize,
                            compressionRatio: zstdStats.compressionRatio,
                            compressionSpeed: zstdStats.compressionSpeed,
                            memoryUsageBytes: zstdStats.memoryUsageBytes,
                            compressionLevel: zstdLevel,
                        }}
                        isLoading={isProcessing}
                        onDownload={handleDownload}
                        onDecompress={handleDecompress}
                        onDownloadDecompressed={handleDecompressedDownload}
                        hasDecompression={!!brotliDecompressedUrl || !!zstdDecompressedUrl}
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

            <div style={{ marginTop: 16, marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                {/* EXISTING SUMMARY CONTROLS */}
                <button onClick={() => setShowSummaryCard(prev => !prev)} className="download-button">
                    {showSummaryCard ? "Hide Summary" : "Show Summary"}
                </button>
                <button onClick={exportSummaryJSON} className="download-button">Export Summary (JSON)</button>
                <button onClick={exportSummaryCSV} className="download-button">Export Summary (CSV)</button>

                {/* NEW FILE-TYPE SUMMARY CONTROLS */}
                <button onClick={() => setShowFileTypeSummary(prev => !prev)} className="download-button" style={{ marginLeft: 12 }}>
                    {showFileTypeSummary ? "Hide File-Type Summary" : "Show File-Type Summary"}
                </button>
                <button onClick={exportFileTypeSummaryJSON} className="download-button">Export File-Type (JSON)</button>
                <button onClick={exportFileTypeSummaryCSV} className="download-button">Export File-Type (CSV)</button>

                {/* EXISTING LEVEL-FOCUSED SUMMARY CONTROLS */}
                <button onClick={() => setShowLevelFocusedSummary(prev => !prev)} className="download-button" style={{ marginLeft: 12 }}>
                    {showLevelFocusedSummary ? "Hide Level-Focused Summary" : "Show Level-Focused Summary"}
                </button>
                <button onClick={exportLevelFocusedJSON} className="download-button">Export Level-Focused (JSON)</button>
                <button onClick={exportLevelFocusedCSV} className="download-button">Export Level-Focused (CSV)</button>
            </div>

            {/* NEW FILE-TYPE SUMMARY CARD WITH GRAPHICS */}
            {showFileTypeSummary && (
                <Card className="card">
                    <CardHeader className="card-header">
                        <CardTitle className="card-title">File-Type Summary (Compression Across File Types)</CardTitle>
                        <p className="p">Aggregated metrics grouped by file type (e.g., PDF, CSV, TXT, PNG, JPEG, etc.), including compression quality score.</p>
                    </CardHeader>
                    <CardContent className="results-part">
                        {Object.keys(fileTypeSummary).length === 0 ? (
                            <div>No file-type summary available. Run compression to generate data.</div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                                {Object.keys(fileTypeSummary).sort().map((fileType) => {
                                    const fileSummary = fileTypeSummary[fileType] || {};

                                    // Prepare data for charts
                                    const chartData = [
                                        {
                                            metric: "Compression Ratio",
                                            Brotli: fileSummary["Brotli"]?.compressionRatio ? Number(fileSummary["Brotli"].compressionRatio).toFixed(4) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.compressionRatio ? Number(fileSummary["Zstandard"].compressionRatio).toFixed(4) : 0,
                                        },
                                        {
                                            metric: "Comp. Speed (MB/s)",
                                            Brotli: fileSummary["Brotli"]?.compressionSpeed ? Number(fileSummary["Brotli"].compressionSpeed).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.compressionSpeed ? Number(fileSummary["Zstandard"].compressionSpeed).toFixed(2) : 0,
                                        },
                                        {
                                            metric: "Decomp. Speed (MB/s)",
                                            Brotli: fileSummary["Brotli"]?.decompressionSpeed ? Number(fileSummary["Brotli"].decompressionSpeed).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.decompressionSpeed ? Number(fileSummary["Zstandard"].decompressionSpeed).toFixed(2) : 0,
                                        },
                                        {
                                            metric: "Memory (KB)",
                                            Brotli: fileSummary["Brotli"]?.memoryUsageBytes ? Number(fileSummary["Brotli"].memoryUsageBytes / 1024).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.memoryUsageBytes ? Number(fileSummary["Zstandard"].memoryUsageBytes / 1024).toFixed(2) : 0,
                                        },
                                        {
                                            metric: "Quality Score",
                                            Brotli: fileSummary["Brotli"]?.compressionQuality ? Number(fileSummary["Brotli"].compressionQuality).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.compressionQuality ? Number(fileSummary["Zstandard"].compressionQuality).toFixed(2) : 0,
                                        },
                                        {
                                            metric: "Match %",
                                            Brotli: fileSummary["Brotli"]?.matchPercentage ? Number(fileSummary["Brotli"].matchPercentage).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.matchPercentage ? Number(fileSummary["Zstandard"].matchPercentage).toFixed(2) : 0,
                                        },
                                    ];

                                    return (
                                        <div key={fileType} style={{ border: "1px solid #ddd", padding: 12, borderRadius: 8 }}>
                                            <h4 style={{ margin: 0, marginBottom: 12, textTransform: "uppercase", color: "#1f2937" }}>
                                                File Type: .{fileType}
                                            </h4>

                                            {/* Charts side-by-side */}
                                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                                                {/* Bar Chart */}
                                                <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6 }}>
                                                    <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Metrics Comparison</h5>
                                                    <ResponsiveContainer width="100%" height={320}>
                                                        <BarChart data={chartData}>
                                                            <CartesianGrid strokeDasharray="3 3" />
                                                            <XAxis dataKey="metric" angle={-45} textAnchor="end" height={90} />
                                                            <YAxis />
                                                            <Tooltip />
                                                            <Legend />
                                                            <Bar dataKey="Brotli" fill="#2563eb" />
                                                            <Bar dataKey="Zstandard" fill="#059669" />
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                </div>

                                                {/* Summary Table with Difference and Better columns */}
                                                <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6, overflowX: "auto" }}>
                                                    <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Summary Table</h5>
                                                    <table style={{ width: "100%", fontSize: 11, borderCollapse: "collapse" }}>
                                                        <thead>
                                                            <tr style={{ textAlign: "left", borderBottom: "1px solid #eee", background: "#f9fafb" }}>
                                                                <th style={{ padding: "6px", width: "22%" }}>Metric</th>
                                                                <th style={{ padding: "6px", width: "18%" }}>Brotli</th>
                                                                <th style={{ padding: "6px", width: "18%" }}>Zstandard</th>
                                                                <th style={{ padding: "6px", width: "18%" }}>Difference</th>
                                                                <th style={{ padding: "6px", width: "12%" }}>Better</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {["compressionRatio","compressionSpeed","decompressionSpeed","memoryUsageBytes","matchPercentage","compressionQuality","trialsPerformed"].map(metric => {
                                                                const bro = fileSummary["Brotli"] ?? {};
                                                                const zst = fileSummary["Zstandard"] ?? {};
                                                                
                                                                let broVal = Number(bro[metric]);
                                                                let zstVal = Number(zst[metric]);

                                                                const fmt = (val, m) => {
                                                                    if (val === null || val === undefined || val === "") return "N/A";
                                                                    if (m === "compressionRatio") return Number(val).toFixed(4);
                                                                    if (m === "compressionSpeed" || m === "decompressionSpeed") return Number(val).toFixed(2) + " MB/s";
                                                                    if (m === "memoryUsageBytes") return Number(val).toFixed(0) + " bytes";
                                                                    if (m === "matchPercentage") return Number(val).toFixed(2) + "%";
                                                                    if (m === "compressionQuality") return Number(val).toFixed(2);
                                                                    return String(val);
                                                                };
                                                                const labelMap = {
                                                                    compressionRatio: "Avg Compression Ratio",
                                                                    compressionSpeed: "Avg Compression Speed",
                                                                    decompressionSpeed: "Avg Decompression Speed",
                                                                    memoryUsageBytes: "Avg Memory Usage",
                                                                    matchPercentage: "Avg Match %",
                                                                    compressionQuality: "Compression Quality Score",
                                                                    trialsPerformed: "Trials (performed)"
                                                                };

                                                                let diff = "N/A";
                                                                let better = "";

                                                                if (Number.isFinite(broVal) && Number.isFinite(zstVal) && metric !== "trialsPerformed") {
                                                                    const delta = Math.abs(broVal - zstVal);
                                                                    const pctDiff = broVal !== 0 ? ((delta / broVal) * 100).toFixed(1) : "N/A";
                                                                    diff = `${pctDiff}%`;

                                                                    // determine which is better
                                                                    if (metric === "compressionRatio" || metric === "memoryUsageBytes") {
                                                                        // lower is better
                                                                        better = broVal < zstVal ? "Brotli" : broVal > zstVal ? "Zstandard" : "Tie";
                                                                    } else {
                                                                        // higher is better (speed, match %, quality score)
                                                                        better = broVal > zstVal ? "Brotli" : broVal < zstVal ? "Zstandard" : "Tie";
                                                                    }
                                                                }

                                                                return (
                                                                    <tr key={metric} style={{ borderBottom: "1px solid #fafafa" }}>
                                                                        <td style={{ padding: "6px", fontSize: 10 }}>{labelMap[metric]}</td>
                                                                        <td style={{ padding: "6px", fontSize: 10 }}>{fmt(broVal, metric)}</td>
                                                                        <td style={{ padding: "6px", fontSize: 10 }}>{fmt(zstVal, metric)}</td>
                                                                        <td style={{ padding: "6px", fontSize: 10 }}>{diff}</td>
                                                                        <td style={{ padding: "6px", fontSize: 10, fontWeight: "bold", color: better === "Brotli" ? "#2563eb" : better === "Zstandard" ? "#059669" : "#666" }}>{better}</td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* EXISTING SUMMARY CARD WITH GRAPHICS */}
            {showSummaryCard && (
                <Card className="card">
                    <CardHeader className="card-header">
                        <CardTitle className="card-title">Summary Comparison (per-file, all levels averaged)</CardTitle>
                        <p className="p">Averaged across trials then across algorithm levels — one line per algorithm per file.</p>
                    </CardHeader>
                    <CardContent className="results-part">
                        {Object.keys(summaryData).length === 0 ? (
                            <div>No summary available. Run compression to generate data.</div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                                {Object.keys(summaryData).map((fileName) => {
                                    const fileSummary = summaryData[fileName] || {};

                                    // Prepare data for charts
                                    const chartData = [
                                        {
                                            metric: "Compression Ratio",
                                            Brotli: fileSummary["Brotli"]?.compressionRatio ? Number(fileSummary["Brotli"].compressionRatio).toFixed(4) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.compressionRatio ? Number(fileSummary["Zstandard"].compressionRatio).toFixed(4) : 0,
                                        },
                                        {
                                            metric: "Comp. Speed (MB/s)",
                                            Brotli: fileSummary["Brotli"]?.compressionSpeed ? Number(fileSummary["Brotli"].compressionSpeed).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.compressionSpeed ? Number(fileSummary["Zstandard"].compressionSpeed).toFixed(2) : 0,
                                        },
                                        {
                                            metric: "Decomp. Speed (MB/s)",
                                            Brotli: fileSummary["Brotli"]?.decompressionSpeed ? Number(fileSummary["Brotli"].decompressionSpeed).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.decompressionSpeed ? Number(fileSummary["Zstandard"].decompressionSpeed).toFixed(2) : 0,
                                        },
                                        {
                                            metric: "Memory (KB)",
                                            Brotli: fileSummary["Brotli"]?.memoryUsageBytes ? Number(fileSummary["Brotli"].memoryUsageBytes / 1024).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.memoryUsageBytes ? Number(fileSummary["Zstandard"].memoryUsageBytes / 1024).toFixed(2) : 0,
                                        },
                                        {
                                            metric: "Quality Score",
                                            Brotli: fileSummary["Brotli"]?.compressionQuality ? Number(fileSummary["Brotli"].compressionQuality).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.compressionQuality ? Number(fileSummary["Zstandard"].compressionQuality).toFixed(2) : 0,
                                        },
                                        {
                                            metric: "Match %",
                                            Brotli: fileSummary["Brotli"]?.matchPercentage ? Number(fileSummary["Brotli"].matchPercentage).toFixed(2) : 0,
                                            Zstandard: fileSummary["Zstandard"]?.matchPercentage ? Number(fileSummary["Zstandard"].matchPercentage).toFixed(2) : 0,
                                        },
                                    ];

                                    return (
                                        <div key={fileName} style={{ border: "1px solid #ddd", padding: 12, borderRadius: 8 }}>
                                            <h4 style={{ margin: 0, marginBottom: 12 }}>{fileName}</h4>

                                            {/* Charts side-by-side */}
                                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                                                {/* Bar Chart */}
                                                <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6 }}>
                                                    <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Metrics Comparison</h5>
                                                    <ResponsiveContainer width="100%" height={320}>
                                                        <BarChart data={chartData}>
                                                            <CartesianGrid strokeDasharray="3 3" />
                                                            <XAxis dataKey="metric" angle={-45} textAnchor="end" height={90} />
                                                            <YAxis />
                                                            <Tooltip />
                                                            <Legend />
                                                            <Bar dataKey="Brotli" fill="#2563eb" />
                                                            <Bar dataKey="Zstandard" fill="#059669" />
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                </div>

                                                {/* Summary Table */}
                                                <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6, overflowX: "auto" }}>
                                                    <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Summary Table</h5>
                                                    <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
                                                        <thead>
                                                            <tr style={{ textAlign: "left", borderBottom: "1px solid #eee", background: "#f9fafb" }}>
                                                                <th style={{ padding: "6px", width: "40%" }}>Metric</th>
                                                                <th style={{ padding: "6px", width: "30%" }}>Brotli</th>
                                                                <th style={{ padding: "6px", width: "30%" }}>Zstandard</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {["compressionRatio","compressionSpeed","decompressionSpeed","memoryUsageBytes","matchPercentage","trialsPerformed"].map(metric => {
                                                                const bro = fileSummary["Brotli"] ?? {};
                                                                const zst = fileSummary["Zstandard"] ?? {};
                                                                const fmt = (val, m) => {
                                                                    if (val === null || val === undefined || val === "") return "N/A";
                                                                    if (m === "compressionRatio") return Number(val).toFixed(4);
                                                                    if (m === "compressionSpeed" || m === "decompressionSpeed") return Number(val).toFixed(2) + " MB/s";
                                                                    if (m === "memoryUsageBytes") return Number(val).toFixed(0) + " bytes";
                                                                    if (m === "matchPercentage") return Number(val).toFixed(2) + "%";
                                                                    if (m === "compressionQuality") return Number(val).toFixed(2);
                                                                    return String(val);
                                                                };
                                                                const labelMap = {
                                                                    compressionRatio: "Avg Compression Ratio",
                                                                    compressionSpeed: "Avg Compression Speed",
                                                                    decompressionSpeed: "Avg Decompression Speed",
                                                                    memoryUsageBytes: "Avg Memory Usage",
                                                                    matchPercentage: "Avg Match %",
                                                                    compressionQuality: "Compression Quality Score",
                                                                    trialsPerformed: "Trials (performed)"
                                                                };
                                                                return (
                                                                    <tr key={metric} style={{ borderBottom: "1px solid #fafafa" }}>
                                                                        <td style={{ padding: "6px", fontSize: 11 }}>{labelMap[metric]}</td>
                                                                        <td style={{ padding: "6px", fontSize: 11 }}>{fmt(bro[metric], metric)}</td>
                                                                        <td style={{ padding: "6px", fontSize: 11 }}>{fmt(zst[metric], metric)}</td>
                                                                    </tr>
                                                                );
                                                            })}

                                                            {["compressionQuality"].map(metric => {
                                                               const bro = fileSummary["Brotli"] ?? {};
                                                               const zst = fileSummary["Zstandard"] ?? {};
                                                               const fmtQ = (val) => (val === null || val === undefined || val === "" ? "N/A" : Number(val).toFixed(2));
                                                               return (
                                                                   <tr key={metric} style={{ borderBottom: "1px solid #fafafa" }}>
                                                                       <td style={{ padding: "6px", fontSize: 11 }}>Compression Quality Score</td>
                                                                       <td style={{ padding: "6px", fontSize: 11 }}>{fmtQ(bro.compressionQuality)}</td>
                                                                       <td style={{ padding: "6px", fontSize: 11 }}>{fmtQ(zst.compressionQuality)}</td>
                                                                   </tr>
                                                               );
                                                           })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* NEW LEVEL-FOCUSED SUMMARY CARD WITH GRAPHICS */}
            {showLevelFocusedSummary && (
                <Card className="card">
                    <CardHeader className="card-header">
                        <CardTitle className="card-title">Level-Focused Summary (Lowest / Medium / Highest)</CardTitle>
                        <p className="p">Comparison focused on lowest level (fastest), medium level (balanced), and highest level (maximum) for each algorithm per file.</p>
                    </CardHeader>
                    <CardContent className="results-part">
                        {Object.keys(levelFocusedSummary).length === 0 ? (
                            <div>No level-focused summary available. Run compression to generate data.</div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                                {Object.keys(levelFocusedSummary).map((fileName) => {
                                    const fileSummary = levelFocusedSummary[fileName] || {};

                                    // Prepare data for level-focused charts (lowest, medium, highest)
                                    const levelChartData = ["lowest", "medium", "highest"].map(cat => {
                                        const bro = fileSummary["Brotli"]?.[cat] ?? {};
                                        const zst = fileSummary["Zstandard"]?.[cat] ?? {};
                                        return {
                                            level: cat === "lowest" ? "🚀 Lowest" : cat === "medium" ? "⚖️ Medium" : "🔒 Highest",
                                            "Brotli Ratio": Number(bro.compressionRatio || 0).toFixed(4),
                                            "Zstandard Ratio": Number(zst.compressionRatio || 0).toFixed(4),
                                            "Brotli Comp Speed": Number(bro.compressionSpeed || 0).toFixed(2),
                                            "Zstandard Comp Speed": Number(zst.compressionSpeed || 0).toFixed(2),
                                            "Brotli Decomp Speed": Number(bro.decompressionSpeed || 0).toFixed(2),
                                            "Zstandard Decomp Speed": Number(zst.decompressionSpeed || 0).toFixed(2),
                                            "Brotli Memory": Number(bro.memoryUsageBytes || 0).toFixed(0),
                                            "Zstandard Memory": Number(zst.memoryUsageBytes || 0).toFixed(0),
                                            "Brotli Quality": Number(computeCompressionQuality(bro.compressionRatio, bro.compressionSpeed, bro.decompressionSpeed, bro.memoryUsageBytes) || 0).toFixed(2),
                                            "Zstandard Quality": Number(computeCompressionQuality(zst.compressionRatio, zst.compressionSpeed, zst.decompressionSpeed, zst.memoryUsageBytes) || 0).toFixed(2),
                                            "Brotli Match": Number(bro.matchPercentage || 0).toFixed(2),
                                            "Zstandard Match": Number(zst.matchPercentage || 0).toFixed(2),
                                        };
                                    });

                                    return (
                                        <div key={fileName} style={{ border: "1px solid #ddd", padding: 12, borderRadius: 8 }}>
                                            <h4 style={{ margin: 0, marginBottom: 16 }}>{fileName}</h4>

                                            {/* Charts grid: 3x2 layout for all metrics */}
                                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                                                {/* Compression Ratio Chart */}
                                                <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6 }}>
                                                    <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Compression Ratio by Level</h5>
                                                    <ResponsiveContainer width="100%" height={280}>
                                                        <BarChart data={levelChartData}>
                                                            <CartesianGrid strokeDasharray="3 3" />
                                                            <XAxis dataKey="level" />
                                                            <YAxis />
                                                            <Tooltip />
                                                            <Legend />
                                                            <Bar dataKey="Brotli Ratio" fill="#2563eb" />
                                                            <Bar dataKey="Zstandard Ratio" fill="#059669" />
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                </div>

                                                {/* Compression Speed Chart */}
                                                <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6 }}>
                                                    <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Compression Speed (MB/s) by Level</h5>
                                                    <ResponsiveContainer width="100%" height={280}>
                                                        <LineChart data={levelChartData}>
                                                            <CartesianGrid strokeDasharray="3 3" />
                                                            <XAxis dataKey="level" />
                                                            <YAxis />
                                                            <Tooltip />
                                                            <Legend />
                                                            <Line type="monotone" dataKey="Brotli Comp Speed" stroke="#2563eb" strokeWidth={2} />
                                                            <Line type="monotone" dataKey="Zstandard Comp Speed" stroke="#059669" strokeWidth={2} />
                                                        </LineChart>
                                                    </ResponsiveContainer>
                                                </div>

                                                {/* Decompression Speed Chart */}
                                                <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6 }}>
                                                    <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Decompression Speed (MB/s) by Level</h5>
                                                    <ResponsiveContainer width="100%" height={280}>
                                                        <LineChart data={levelChartData}>
                                                            <CartesianGrid strokeDasharray="3 3" />
                                                            <XAxis dataKey="level" />
                                                            <YAxis />
                                                            <Tooltip />
                                                            <Legend />
                                                            <Line type="monotone" dataKey="Brotli Decomp Speed" stroke="#2563eb" strokeWidth={2} />
                                                            <Line type="monotone" dataKey="Zstandard Decomp Speed" stroke="#059669" strokeWidth={2} />
                                                        </LineChart>
                                                    </ResponsiveContainer>
                                                </div>

                                                {/* Memory Usage Chart */}
                                                <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6 }}>
                                                    <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Memory Usage (bytes) by Level</h5>
                                                    <ResponsiveContainer width="100%" height={280}>
                                                        <BarChart data={levelChartData}>
                                                            <CartesianGrid strokeDasharray="3 3" />
                                                            <XAxis dataKey="level" />
                                                            <YAxis />
                                                            <Tooltip />
                                                            <Legend />
                                                            <Bar dataKey="Brotli Memory" fill="#2563eb" />
                                                            <Bar dataKey="Zstandard Memory" fill="#059669" />
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                </div>

                                                {/* Quality Score Chart */}
                                                <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6 }}>
                                                    <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Quality Score by Level</h5>
                                                    <ResponsiveContainer width="100%" height={280}>
                                                        <LineChart data={levelChartData}>
                                                            <CartesianGrid strokeDasharray="3 3" />
                                                            <XAxis dataKey="level" />
                                                            <YAxis />
                                                            <Tooltip />
                                                            <Legend />
                                                            <Line type="monotone" dataKey="Brotli Quality" stroke="#2563eb" strokeWidth={2} />
                                                            <Line type="monotone" dataKey="Zstandard Quality" stroke="#059669" strokeWidth={2} />
                                                        </LineChart>
                                                    </ResponsiveContainer>
                                                </div>

                                                {/* Match % Chart (only if decompression data available) */}
                                                {levelChartData.some(d => Number(d["Brotli Match"]) > 0 || Number(d["Zstandard Match"]) > 0) && (
                                                    <div style={{ border: "1px solid #eee", padding: 8, borderRadius: 6 }}>
                                                        <h5 style={{ margin: "0 0 8px 0", fontSize: 13 }}>Match % by Level</h5>
                                                        <ResponsiveContainer width="100%" height={280}>
                                                            <BarChart data={levelChartData}>
                                                                <CartesianGrid strokeDasharray="3 3" />
                                                                <XAxis dataKey="level" />
                                                                <YAxis />
                                                                <Tooltip />
                                                                <Legend />
                                                                <Bar dataKey="Brotli Match" fill="#2563eb" />
                                                                <Bar dataKey="Zstandard Match" fill="#059669" />
                                                            </BarChart>
                                                        </ResponsiveContainer>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Detailed tables for each level */}
                                            {["lowest", "medium", "highest"].map((category) => (
                                                <div key={category} style={{ marginTop: 12 }}>
                                                    <h5 style={{ margin: "8px 0", textTransform: "capitalize", color: category === "lowest" ? "#d97706" : category === "medium" ? "#2563eb" : "#059669" }}>
                                                        {category === "lowest" ? "🚀 Lowest Level (Fastest)" : category === "medium" ? "⚖️ Medium Level (Balanced)" : "🔒 Highest Level (Maximum)"}
                                                    </h5>

                                                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                                                        <thead>
                                                            <tr style={{ textAlign: "left", borderBottom: "1px solid #eee", background: "#f9fafb" }}>
                                                                <th style={{ width: "20%", padding: "6px" }}>Metric</th>
                                                                <th style={{ width: "15%", padding: "6px" }}>Brotli (Lv. {fileSummary["Brotli"]?.[category]?.level ?? "N/A"})</th>
                                                                <th style={{ width: "15%", padding: "6px" }}>Zstandard (Lv. {fileSummary["Zstandard"]?.[category]?.level ?? "N/A"})</th>
                                                                <th style={{ width: "15%", padding: "6px" }}>Difference</th>
                                                                <th style={{ width: "12%", padding: "6px" }}>Better</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {["compressionRatio","compressionSpeed","decompressionSpeed","memoryUsageBytes","matchPercentage","compressionQuality"].map(metric => {
                                                                const bro = fileSummary["Brotli"]?.[category] ?? {};
                                                                const zst = fileSummary["Zstandard"]?.[category] ?? {};
                                                                
                                                                let broVal = Number(bro[metric]);
                                                                let zstVal = Number(zst[metric]);

                                                                // Compute quality score if metric is compressionQuality
                                                                if (metric === "compressionQuality") {
                                                                    broVal = computeCompressionQuality(bro.compressionRatio, bro.compressionSpeed, bro.decompressionSpeed, bro.memoryUsageBytes) || 0;
                                                                    zstVal = computeCompressionQuality(zst.compressionRatio, zst.compressionSpeed, zst.decompressionSpeed, zst.memoryUsageBytes) || 0;
                                                                }

                                                                const fmt = (val, m) => {
                                                                    if (val === null || val === undefined || val === "") return "N/A";
                                                                    if (m === "compressionRatio") return Number(val).toFixed(4);
                                                                    if (m === "compressionSpeed" || m === "decompressionSpeed") return Number(val).toFixed(2);
                                                                    if (m === "memoryUsageBytes") return Number(val).toFixed(0);
                                                                    if (m === "matchPercentage" || m === "compressionQuality") return Number(val).toFixed(2);
                                                                    return String(val);
                                                                };
                                                                const getUnit = (m) => {
                                                                    if (m === "compressionSpeed" || m === "decompressionSpeed") return " MB/s";
                                                                    if (m === "memoryUsageBytes") return " bytes";
                                                                    if (m === "matchPercentage") return "%";
                                                                    return "";
                                                                };
                                                                const labelMap = {
                                                                    compressionRatio: "Compression Ratio",
                                                                    compressionSpeed: "Compression Speed",
                                                                    decompressionSpeed: "Decompression Speed",
                                                                    memoryUsageBytes: "Memory Usage",
                                                                    matchPercentage: "Match %",
                                                                    compressionQuality: "Quality Score"
                                                                };

                                                                let diff = "N/A";
                                                                let better = "";
                                                            
                                                                if (Number.isFinite(broVal) && Number.isFinite(zstVal)) {
                                                                    const delta = Math.abs(broVal - zstVal);
                                                                    const pctDiff = broVal !== 0 ? ((delta / broVal) * 100).toFixed(1) : "N/A";
                                                                    diff = `${pctDiff}%`;

                                                                    // determine which is better based on metric type
                                                                    if (metric === "compressionRatio" || metric === "memoryUsageBytes") {
                                                                        // lower is better
                                                                        better = broVal < zstVal ? "Brotli" : broVal > zstVal ? "Zstandard" : "Tie";
                                                                    } else {
                                                                        // higher is better (speed, match %, quality score)
                                                                        better = broVal > zstVal ? "Brotli" : broVal < zstVal ? "Zstandard" : "Tie";
                                                                    }
                                                                }

                                                                return (
                                                                    <tr key={metric} style={{ borderBottom: "1px solid #fafafa" }}>
                                                                        <td style={{ padding: "6px" }}>{labelMap[metric]}</td>
                                                                        <td style={{ padding: "6px" }}>{fmt(broVal, metric)}{getUnit(metric)}</td>
                                                                        <td style={{ padding: "6px" }}>{fmt(zstVal, metric)}{getUnit(metric)}</td>
                                                                        <td style={{ padding: "6px" }}>{diff}</td>
                                                                        <td style={{ padding: "6px", fontWeight: "bold", color: better === "Brotli" ? "#2563eb" : better === "Zstandard" ? "#059669" : "#666" }}>{better}</td>
                                                                    </tr>
                                                                );
                                                            })}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            ))}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

        {/* Processing modal component (non-blocking overlay so dropzone still works) */}
        {isProcessing && (
            <div style={{
                position: "fixed",
                top: 0,
                left: 0,
                width: "100vw",
                height: "100vh",
                background: "rgba(0,0,0,0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 9999,
                pointerEvents: "none", // allow underlying dropzone to receive drag/drop
            }} role="status" aria-live="polite">
                <div style={{
                    background: "#fff",
                    padding: 18,
                    borderRadius: 8,
                    width: 360,
                    maxWidth: "90%",
                    boxShadow: "0 6px 24px rgba(0,0,0,0.2)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 8,
                    textAlign: "center",
                    pointerEvents: "auto", // enable buttons inside modal
                }}>
                    <svg viewBox="0 0 50 50" style={{ width: 56, height: 56 }} aria-hidden="true">
                        <circle cx="25" cy="25" r="20" stroke="#2563eb" strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray="31.415,31.415" transform="rotate(-90 25 25)">
                            <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="1s" repeatCount="indefinite" />
                        </circle>
                    </svg>

                    <h3 style={{ margin: 0, fontSize: 18 }}>Processing...</h3>
                    <div style={{ fontSize: 13, color: "#333" }}>
                        Compressing {files.length} file{files.length !== 1 ? "s" : ""} — please wait
                    </div>
                    <div style={{ fontSize: 12, color: "#555" }}>
                        Concurrency: {parallelCompression ? trialCount : 1} · Mode: {benchmarkMode}{parallelCompression ? " · ParallelLevels" : ""}
                    </div>

                    <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                        <button
                            onClick={() => {/* keep running, simply close modal if you want */}}
                            style={{ padding: "6px 10px", borderRadius: 6, border: "none", background: "#2563eb", color: "#fff", cursor: "pointer" }}
                        >
                            Keep Running
                        </button>
                    </div>
                </div>
            </div>
        )}

            {/* ...existing Compression Results Card and rest of the page ... */}
        </div>
    );
};

export default CompressPage;
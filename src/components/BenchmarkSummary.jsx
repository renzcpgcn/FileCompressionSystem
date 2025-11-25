import React from "react";

const BenchmarkSummary = ({ originalFile, fileName, logs = [] }) => {
  const groupByAlgoAndLevel = () => {
    const grouped = {};

    logs.forEach(log => {
      const key = `${log.algorithm}-${log.compressionLevel}`;
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(log);
    });

    return grouped;
  };

  const groupedLogs = groupByAlgoAndLevel();

    const computeStats = (entries) => {
        const count = entries.length;
        const avg = (key) => {
    const valid = entries
      .map(log => parseFloat(log[key]))
      .filter(val => !isNaN(val));
    return valid.length > 0
      ? valid.reduce((sum, val) => sum + val, 0) / valid.length
      : null;
  };


        return {
        originalSize: avg("originalSize"),
        compressedSize: avg("compressedSize"),
        compressionRatio: avg("compressionRatio"),
        compressionSpeed: avg("compressionSpeed"),
        decompressionSpeed: avg("decompressionSpeed"),
        memoryUsageBytes: avg("memoryUsageBytes"),
        hashMatchRate: entries.filter(e => e.hashMatch === true).length / count * 100,
        matchPercentage: avg("matchPercentage"),

        };
    };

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
        <div className="benchmark-summary">
        <h2 style={{ textAlign: "center", marginBottom: 10 }}>Multiple Compression Summary for ( 
            <span style={{ color: "red" }}>{fileName}</span>
            <span> </span>
            <span style={{ color: "green" }}>{formatSize(originalFile.size)}</span>)</h2>
        <table className="compression-log-table">
            <thead>
            <tr>
                <th>Algorithm</th>
                <th>Compression Level</th>
                <th>Avg Compression Ratio</th>
                <th>Avg Compression Speed (MB/s)</th>
                <th>Avg Decompress Speed(MB/s)</th>
                <th>Avg Memory Usage(bytes)</th>
                {/* <th>Hash Match %</th> */}
                <th>Avg Match %</th>
                <th>Trials</th>
            </tr>
            </thead>
            <tbody>
            {Object.entries(groupedLogs).map(([key, entries]) => {
                const [algorithm, level] = key.split("-");
                const stats = computeStats(entries);

                return (
                <tr key={key}>
                    <td>{algorithm}</td>
                    <td>{level}</td>
                    <td>{stats.compressionRatio.toFixed(3)}</td>
                    <td>{stats.compressionSpeed.toFixed(2)}</td>
                    <td>{stats.decompressionSpeed ? stats.decompressionSpeed.toFixed(2) : "N/A"}</td>
                    <td>{Math.round(stats.memoryUsageBytes)}</td>
                    {/* <td>{stats.hashMatchRate.toFixed(1)}%</td> */}
                    <td>{stats.matchPercentage ? stats.matchPercentage.toFixed(2) + "%" : "N/A"}</td>
                    <td>{entries.length}</td>
                </tr>
                );
            })}
            </tbody>
        </table>
        </div>
    );
};

export default BenchmarkSummary;
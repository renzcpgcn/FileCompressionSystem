import React from "react";

const BenchmarkSummary = ({ logs = [] }) => {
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
        const avg = (key) => entries.reduce((sum, log) => sum + log[key], 0) / count;

        return {
        originalSize: avg("originalSize"),
        compressedSize: avg("compressedSize"),
        compressionRatio: avg("compressionRatio"),
        compressionTime: avg("compressionTime"),
        decompressionTime: avg("decompressionTime"),
        memoryUsageBytes: avg("memoryUsageBytes"),
        hashMatchRate: entries.filter(e => e.hashMatch === true).length / count * 100,
        };
    };

    return (
        <div className="benchmark-summary">
        <h2 style={{ textAlign: "center", marginBottom: 10 }}>Multiple Compression Summary</h2>
        <table className="compression-log-table">
            <thead>
            <tr>
                <th>Algorithm</th>
                <th>Level</th>
                <th>Avg Ratio</th>
                <th>Avg Speed (s)</th>
                <th>Avg Decompress (s)</th>
                <th>Avg Memory (bytes)</th>
                <th>Hash Match %</th>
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
                    <td>{(stats.compressionTime / 1000).toFixed(2)}</td>
                    <td>{(stats.decompressionTime / 1000).toFixed(2)}</td>
                    <td>{Math.round(stats.memoryUsageBytes)}</td>
                    <td>{stats.hashMatchRate.toFixed(1)}%</td>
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
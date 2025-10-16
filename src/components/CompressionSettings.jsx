import "../styles/compressionsettings.css"
import React from "react";

const CompressionSettings = ({
  file,
  
  // compressionLevel = 1,
  // onCompressionLevelChange = () => {},
  brotliLevel = 6,
  zstdLevel = 10,
  onBrotliLevelChange = () => {},
  onZstdLevelChange = () => {},

  algorithm = "brotli",
  onAlgorithmChange = () => {},
  parallelCompression = false,
  onParallelCompressionChange = () => {},


  onCompress = () => {},
  isProcessing = false,
}) => {

  const activeLevel = algorithm === "brotli" ? brotliLevel : zstdLevel;
  const setActiveLevel = algorithm === "brotli" ? onBrotliLevelChange : onZstdLevelChange;
  const maxLevel = algorithm === "brotli" ? 11 : 22;

  // const maxLevel = algorithm === "brotli" ? 11 : 22;

  return (
    <div className="compression-container">
      {/* ===== Algorithm Buttons ===== */}
      <h3 className="compression-header">Compression Algorithm </h3>
      <div className="algo-btns">
        <button
          type="button"
          className={`algo-btn ${
            algorithm === "brotli" && !parallelCompression
              ? "active"
              : "inactive"
          }`}
          onClick={() => {
            onAlgorithmChange("brotli");
            if (parallelCompression) onParallelCompressionChange(false);
          }}
        >
          Brotli
        </button>

        <button
          type="button"
          className={`algo-btn ${
            algorithm === "zstd" && !parallelCompression
              ? "active"
              : "inactive"
          }`}
          onClick={() => {
            onAlgorithmChange("zstd");
            if (parallelCompression) onParallelCompressionChange(false);
          }}
        >
          Zstandard
        </button>
      </div>

      {/* ===== Parallel Compression Toggle ===== */}
      <div className="toggle-container">
        <div className="toggle-text">
          <span className="toggle-title">Parallel Compression</span>
          <span className="toggle-desc">
            Compress using both algorithms
          </span>
        </div>

        <label className="switch">
          <input
            type="checkbox"
            checked={parallelCompression}
            onChange={(e) => onParallelCompressionChange(e.target.checked)}
          />
          <span className="slider"></span>
          <span className="slider-circle"></span>
        </label>
      </div>

      {/* ===== Compression Level (hidden if parallel) ===== */}
      {!parallelCompression && (
        <>
          <h3 className="compression-header">Compression Level</h3>

          {/* Slider */}
          <div className="range-container">
            <div className="range-labels">
              <span className="range-label">Fast</span>
              <span className="range-value">Level: {activeLevel}</span>
              <span className="range-label">Maximum</span>
            </div>

            <input
              type="range"
              min={1}
              max={maxLevel}
              // value={compressionLevel}
              value={activeLevel}
              onChange={(e) =>
                // onCompressionLevelChange(parseInt(e.target.value))
                setActiveLevel(parseInt(e.target.value))
              }
              className="range-input"
            />
          </div>

          {/* Preset Buttons */}
          <div className="preset-btns">
            <button
              type="button"
              className={`preset-btn ${
                // compressionLevel === 1 ? "active" : "inactive"
                activeLevel === 1 ? "active" : "inactive"
              }`}
              // onClick={() => onCompressionLevelChange(1)}
              onClick={() => setActiveLevel(1)}
            >
              Fast (1)
            </button>

            {algorithm === "brotli" ? (
              <>
                <button
                  type="button"
                  className={`preset-btn ${
                    // compressionLevel === 6 ? "active" : "inactive"
                    activeLevel === 6 ? "active" : "inactive"
                  }`}
                  // onClick={() => onCompressionLevelChange(6)}
                  onClick={() => setActiveLevel(6)}
                >
                  Balanced (6)
                </button>
                <button
                  type="button"
                  className={`preset-btn ${
                    // compressionLevel === 11 ? "active" : "inactive"
                    activeLevel === 11 ? "active" : "inactive"
                  }`}
                  // onClick={() => onCompressionLevelChange(11)}
                  onClick={() => setActiveLevel(11)}
                >
                  Maximum (11)
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={`preset-btn ${
                    // compressionLevel === 10 ? "active" : "inactive"
                    activeLevel === 10 ? "active" : "inactive"
                  }`}
                  // onClick={() => onCompressionLevelChange(10)}
                  onClick={() => setActiveLevel(10)}
                >
                  Balanced (10)
                </button>
                <button
                  type="button"
                  className={`preset-btn ${
                    // compressionLevel === 22 ? "active" : "inactive"
                    activeLevel === 22 ? "active" : "inactive"
                  }`}
                  // onClick={() => onCompressionLevelChange(22)}
                  onClick={() => setActiveLevel(22)}
                >
                  Maximum (22)
                </button>
              </>
            )}
          </div>

          {/* Description */}
          <div className="compression-desc">
            {algorithm === "brotli" ? (
              <>
                {activeLevel <= 3 && (
                  <p>
                    Faster Brotli compression with moderate file size reduction.
                  </p>
                )}
                {activeLevel > 3 && activeLevel <= 8 && (
                  <p>
                    Balanced Brotli approach between speed and compression ratio.
                  </p>
                )}
                {activeLevel > 8 && (
                  <p>
                    Maximum Brotli compression with slower processing time.
                  </p>
                )}
              </>
            ) : (
              <>
                {activeLevel <= 5 && (
                  <p>
                    Faster Zstandard compression with moderate file size
                    reduction.
                  </p>
                )}
                {activeLevel > 5 && activeLevel <= 15 && (
                  <p>
                    Balanced Zstandard approach between speed and compression
                    ratio.
                  </p>
                )}
                {activeLevel > 15 && (
                  <p>
                    Maximum Zstandard compression with slower processing time.
                  </p>
                )}
              </>
            )}
          </div>
        </>
      )}
        
        <p className="p">
            Files will be compressed using your selected compression algorithm and level.
        </p>
        <button onClick={onCompress} disabled={isProcessing} className="compress-button"> 
            {/* Compress File */}
            {isProcessing ? " (Processing...)" : "Compress File"}
        </button>

    </div>


  );
};

export default CompressionSettings;

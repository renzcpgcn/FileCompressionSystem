import "../styles/compressionsettings.css"
import React from "react";

const CompressionSettings = ({
  file,
  brotliLevel = 1,
  algorithm = "brotli",
  parallelCompression = false,
  isProcessing = false,
  zstdLevel = 1,
  onBrotliLevelChange = () => {},
  onZstdLevelChange = () => {},
  onAlgorithmChange = () => {},
  onParallelCompressionChange = () => {},
  onCompress = () => {},
  
}) => {

  const activeLevel = algorithm === "brotli" ? brotliLevel : zstdLevel;
  const setActiveLevel = algorithm === "brotli" ? onBrotliLevelChange : onZstdLevelChange;
  const maxLevel = algorithm === "brotli" ? 11 : 22;


  return (
    <div className="compression-container">
      {/* Algorithm Buttons  */}
      <h3 className="compression-header">Compression Algorithm </h3>
      <div className="algo-btns">
        <button
          type="button"
          className={`algo-btn ${
            algorithm === "brotli" || parallelCompression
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
            algorithm === "zstd" || parallelCompression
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

      {/*Both Algorithms Compression Toggle */}
        <div className="toggle-container">
          <div className="toggle-text">
            <span className="toggle-title">Run Both Algorithm</span>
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
      {/* )} */}

      {/*Compression Level (hidden if both algorithm are selected)*/}
      {!parallelCompression && (
        <>
          <h3 className="compression-header">Compression Level
          {algorithm === "brotli" ? (
            <h3 className="compression-header">
              Brotli: 1 - 11
            </h3>
          ) : (
            <h3 className="compression-header">
              Zstandard: 1 - 22
            </h3>
          )
          }</h3>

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
              value={activeLevel}
              onChange={(e) =>
                setActiveLevel(parseInt(e.target.value))
              }
              className="range-input"
              style={{
                background: `linear-gradient(to right, #000 ${((activeLevel - 1) / (maxLevel - 1)) * 100}%, #d9d9d9 0%)`
              }}
            />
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

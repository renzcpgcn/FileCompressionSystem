import { Link } from "react-router-dom";
import { ArrowRight, BarChart, FileArchive, Zap } from "lucide-react";
import { FileUp, Settings, Download } from "lucide-react";
import "../styles/homepage.css";


const HomePage = () => {
    return (
        <div className="homepage-container">
            {/* div for upper section */}
            <div className="intro-section">
                <h1>Data Compression System</h1>
                <p>Compress your files using Brotli and Zstandard compression algorithm.</p>
                <Link to="/compress" className="button">
                    <button className="button">
                        Get Started 
                        {/* <ArrowRight /> */}
                    </button>
                </Link>
            </div>

            {/* div for feature */}
            <div className="feature-section">
                <div className="feature-content">
                    <h2>
                        Key Features
                    </h2>
                    <div className="feature-grid">
                        {/* first feature */}
                        <div className="feature">
                            <div className="icon">
                                <FileArchive/>
                            </div>
                            <p className="paragraph">This system implements custom versions of two industry-standard compression algorithms:</p>
                            <h3 className="h3">Brotli Compression</h3>
                            <p className="paragraph">Utilize Google's Brotli compression algorithm.
                                <li>
                                    Based on <a href="https://www.rfc-editor.org/rfc/rfc7932">RFC 7932</a> by IETF. 
                                    Our implementation uses Huffman coding and a simplified static dictionary to simulate Brotli’s core logic.
                                </li>
                            </p>
                            <h3 className="h3">ZStandard Compression</h3>
                            <p className="paragraph">
                                Leverage Zstandard’s cutting-edge compression algorithm.
                                <li>
                                    Based on <a href="https://www.rfc-editor.org/rfc/rfc8878.pdf">RFC 8878</a>. 
                                    Our version applies windowed match searching and Huffman encoding to replicate Zstandard’s compression behavior.
                                </li>
                            </p>
                            <p className="paragraph">
                            While our system does not replicate the full RFC bitstream formats, it adheres to the algorithmic principles outlined in these standards for educational and benchmarking purposes.
                            </p>
                        </div>

                        {/* second feature */}
                        <div className="feature">
                            <div className="icon">
                                <Zap/>
                            </div>
                            <h3 className="h3">Adjustable Levels</h3>
                            <p className="paragraph">
                                Fine-tune your compression with adjustable compression levels
                                from 1 (fastest) to 11 (maximum compression).
                            </p>
                            <p className="paragraph">
                                Fine-tune your compression with Zstandard’s adjustable levels,
                                offering a balance between speed and maximum efficiency from
                                level 1 to 22.
                            </p>
                        </div>

                        {/* third feature */}
                        <div className="feature">
                            <div className="icon">
                                <BarChart/>
                            </div>
                            <h3 className="h3">Detailed Analytics</h3>
                            <p className="paragraph">
                                View comprehensive statistics about your compressed files,
                                including size reduction and compression time.
                            </p>
                        </div>

                    </div>
                </div>
            </div>

            {/* div for steps */}
            <div className="steps-outer-cont">

                <div className="steps-container">
                    <div>
                        <h2 className="h2">How It Works</h2>
                        <p className="paragraph-center">Compress files using either Brotli or Zstandard algortihm</p>
                    </div>

                    <div className="steps-section">

                        <div className="steps">
                            <div className="icon-steps-cont">
                                <FileUp className="icon-steps"/>
                            </div>
                            <h3>1. Upload File</h3>
                            <p>Upload supported file you want to compress</p>
                        </div>

                        {/* Arrow */}
                        <div style={{ display: "none" }}>
                            <ArrowRight style={{ height: "1.5rem", width: "1.5rem", color: "#ffffffff" }} />
                        </div>
                        <div style={{ display: "block", marginTop: "0.5rem", marginBottom: "0.5rem" }}>
                            <ArrowRight style={{ height: "1.5rem", width: "1.5rem", color: "#ffffffff"}} />
                        </div>

                        <div className="steps">
                            <div className="icon-steps-cont">
                                <Settings className="icon-steps"/>
                            </div>
                            <h3>2. Adjust Settings</h3>
                            <p>Select the desired compression setting.</p>
                        </div>

                        {/* Arrow */}
                        <div style={{ display: "none" }}>
                            <ArrowRight style={{ height: "1.5rem", width: "1.5rem", color: "#ffffffff" }} />
                        </div>
                        <div style={{ display: "block", marginTop: "0.5rem", marginBottom: "0.5rem" }}>
                            <ArrowRight style={{ height: "1.5rem", width: "1.5rem", color: "#ffffffff"}} />
                        </div>


                        <div className="steps">
                            <div className="icon-steps-cont">
                                <Download className="icon-steps"/>
                            </div>
                            <h3>3. Download</h3>
                            <p>Get your compressed file and view analytics.</p>
                        </div>

                    </div>

                    <div>
                        <Link to="/compress">
                            <button className="button-try">
                                Try It Now
                                {/* <ArrowRight/> */}
                            </button>
                        </Link>
                    </div>
    
                </div>
                
            </div>
        </div>


    )
}

export default HomePage;

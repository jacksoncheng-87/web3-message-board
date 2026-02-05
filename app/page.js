"use client";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "../constants/abi";

export default function Home() {
    const [account, setAccount] = useState("");
    const [message, setMessage] = useState("");
    const [allMessages, setAllMessages] = useState([]);
    const [loading, setLoading] = useState(false);

    // --- 1. 连接钱包 ---
    const connectWallet = async () => {
        if (!window.ethereum) return alert("请安装 MetaMask!");
        try {
            const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
            setAccount(accounts[0]);
        } catch (error) {
            console.error("连接失败", error);
        }
    };

    // --- 2. 获取数据 (加了防报错保护) ---
    const fetchMessages = async () => {
        if (!window.ethereum) return;

        // 这里的 try-catch 是为了防止地址填错导致页面白屏
        try {
            const provider = new ethers.BrowserProvider(window.ethereum);
            const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

            console.log("正在从合约读取数据...");
            const data = await contract.getMessages();
            console.log("拿到原始数据:", data);

            // 数据清洗
            const formattedData = data.map((item) => {
                // 保护逻辑：如果合约没返回时间，就用当前时间，防止报错
                let timeDisplay = "时间未知";
                if (item.timestamp) {
                    timeDisplay = new Date(Number(item.timestamp) * 1000).toLocaleString();
                }

                return {
                    sender: item.sender,
                    content: item.content,
                    timestamp: timeDisplay
                };
            });

            setAllMessages(formattedData.reverse());
        } catch (error) {
            console.error("❌ 读取失败! 请检查 ABI 和 地址是否匹配。", error);
            // 如果报错是 CALL_EXCEPTION，通常是地址填错了，或者是网络选错了
            if (error.code === 'CALL_EXCEPTION') {
                alert("读取失败：请检查 MetaMask 是否在 Sepolia 网络，以及合约地址是否最新。");
            }
        }
    };

    // --- 3. 发送数据 ---
    const sendMessage = async () => {
        if (!message) return alert("写点什么吧");
        if (!account) return alert("请先连接钱包");

        setLoading(true);
        try {
            const provider = new ethers.BrowserProvider(window.ethereum);
            const signer = await provider.getSigner();
            const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

            const tx = await contract.postMessage(message);
            console.log("交易发送:", tx.hash);

            await tx.wait(); // 等待上链

            alert("发布成功!");
            setMessage("");
            fetchMessages();
        } catch (error) {
            console.error("发送失败", error);
            alert("发送失败: " + (error.reason || "请检查控制台"));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMessages();
    }, []);

    return (
        <div className="p-10 max-w-2xl mx-auto bg-gray-50 min-h-screen">
            <div className="bg-white p-6 rounded-xl shadow-md">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-blue-600">Web3 留言板 (重构版)</h1>
                    <button
                        onClick={connectWallet}
                        className="bg-black text-white px-4 py-2 rounded-lg"
                    >
                        {account ? account.slice(0, 6) + "..." : "连接钱包"}
                    </button>
                </div>

                <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full border p-3 rounded-lg mb-4 text-gray-800"
                    placeholder="输入你的留言..."
                    rows="3"
                />

                <button
                    onClick={sendMessage}
                    disabled={loading}
                    className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 disabled:bg-gray-400"
                >
                    {loading ? "正在上链..." : "发布留言"}
                </button>

                <div className="mt-8 space-y-4">
                    <h2 className="font-bold text-gray-700">留言列表 ({allMessages.length})</h2>
                    {allMessages.map((msg, i) => (
                        <div key={i} className="border-b pb-4">
                            <p className="text-lg text-gray-800">{msg.content}</p>
                            <div className="text-xs text-gray-500 mt-1 flex gap-4">
                                <span>用户: {msg.sender.slice(0, 6)}...</span>
                                <span>{msg.timestamp}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
import { RiEmojiStickerLine } from "react-icons/ri";
import { GrAttachment } from "react-icons/gr";
import { IoSend } from "react-icons/io5";
import EmojiPicker from "emoji-picker-react";
import { useEffect, useRef, useState } from "react";

import "./SingleChatMessageBar.css";
import { useAppStore } from "../../../store";
import { useSocket } from "../../../context/SocketContext";
import upload from "../../../lib/upload";

const SingleChatMessageBar = () => {
  const emojiRef = useRef();
  const fileInputRef = useRef();
  const messageInputRef = useRef();

  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [message, setMessage] = useState("");

  const socket = useSocket();

  const {
    selectedChatType,
    selectedChatData,
    userInfo,
    setRefreshChatList,
    setActiveChatId,
    setPlaceholderMessage,
    setShowFileUploadPlaceholder,
    showFileUploadPlaceholder, // 👈 to conditionally render uploading message
  } = useAppStore();

  useEffect(() => {
    if (messageInputRef.current) {
      messageInputRef.current.focus();
    }
  }, [selectedChatData]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (emojiRef.current && !emojiRef.current.contains(event.target)) {
        setEmojiPickerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleAddEmoji = (emoji) => {
    setMessage((prev) => prev + emoji.emoji);
  };

  const handleSendMessage = () => {
    if (!message.trim()) return;

    const payload = {
      sender: userInfo.id,
      content: message,
      messageType: "text",
      fileUrl: undefined,
    };

    if (selectedChatType === "contact") {
      payload.recipient = selectedChatData._id;
      socket.emit("sendMessage", payload);
    } else if (selectedChatType === "group") {
      payload.groupId = selectedChatData._id;
      socket.emit("sendGroupMessage", payload);
    }

    setActiveChatId(selectedChatData._id);
    setPlaceholderMessage(message);
    setMessage("");
    setRefreshChatList(true);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSendMessage();
    }
  };

  const handleFileAttachmentClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileAttachmentChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("File size exceeds 10MB");
      return;
    }

    try {
      setShowFileUploadPlaceholder(true);
      const fileUrl = await upload(file, selectedChatData._id);

      const filePayload = {
        sender: userInfo.id,
        messageType: "file",
        fileUrl,
      };

      if (selectedChatType === "contact") {
        filePayload.recipient = selectedChatData._id;
        socket.emit("sendMessage", filePayload);
      } else if (selectedChatType === "group") {
        filePayload.groupId = selectedChatData._id;
        socket.emit("sendGroupMessage", filePayload);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setShowFileUploadPlaceholder(false);
    }
  };

  return (
    <div className="message-bar">
      {showFileUploadPlaceholder && (
        <div className="uploading-placeholder">Uploading file...</div>
      )}

      <div className="message-bar-icon enabled-icon">
        <div className="emoji-picker-icon">
          <RiEmojiStickerLine onClick={() => setEmojiPickerOpen(!emojiPickerOpen)} />
          {emojiPickerOpen && (
            <div className="emoji-picker" ref={emojiRef}>
              <EmojiPicker
                theme="dark"
                open={emojiPickerOpen}
                onEmojiClick={handleAddEmoji}
                autoFocusSearch={false}
              />
            </div>
          )}
        </div>
      </div>

      <button className="message-bar-icon" onClick={handleFileAttachmentClick}>
        <GrAttachment />
      </button>

      <input
        type="file"
        className="attachment-hidden-input"
        ref={fileInputRef}
        onChange={handleFileAttachmentChange}
      />

      <div className="message-bar-searchbar">
        <input
          type="text"
          placeholder="Type a message..."
          value={message}
          ref={messageInputRef}
          onChange={(e) => setMessage(e.target.value)}
          className="message-bar-search-input"
          onKeyDown={handleKeyDown}
        />
      </div>

      <div className="message-bar-icon" onClick={handleSendMessage}>
        <IoSend />
      </div>
    </div>
  );
};

export default SingleChatMessageBar;

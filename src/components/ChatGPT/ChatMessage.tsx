import { ActionIcon, Group, useMantineTheme } from "@mantine/core";
import { Prism } from "@mantine/prism";
import {
  IconFileTypePdf,
  IconPlayerStopFilled,
  IconVolume,
} from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { Message } from "ai";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { pollyTts } from "src/utils/polly";
import Braille from "./Braille";
import { i18n } from "next-i18next";
import { api } from "src/utils/api";
import { googleTts } from "src/utils/googleTts";

type Props = {
  message: Message;
  imageSrc: string;
  isLoadingResponse: boolean;
  showBraille: boolean;
  file:
    | {
        content: string;
        name: string;
        messageId: string;
      }
    | undefined;
};

const ChatMessage = ({
  message,
  imageSrc,
  isLoadingResponse,
  showBraille,
  file,
}: Props) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioPaused, setAudioPaused] = useState(true);

  const handleAudioEnded = () => {
    // Audio has finished playing
    setAudioPaused(true);
  };
  useEffect(() => {
    if (!audioRef.current) return;
    const audio = audioRef.current;
    // Add event listener to the audio element
    audio.addEventListener("ended", handleAudioEnded);

    // Clean up the event listener on component unmount
    return () => {
      audio.removeEventListener("ended", handleAudioEnded);
    };
  }, [audioRef]);

  const theme = useMantineTheme();

  const gtts = api.tts.get.useMutation();

  const getAudio = useMutation({
    mutationFn: googleTts,
    onSuccess: (audioUrl) => {
      const audio = new AudioContext();
      audio.resume();
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
        setAudioPaused(false);
      }
    },
  });

  const getRenderedMessage = (m: Message) => {
    if (m.content === "" && m.function_call !== undefined) {
      const functionCallString =
        typeof m.function_call === "string"
          ? m.function_call
          : JSON.stringify(m.function_call);
      return (
        <>
          {functionCallString.split("\\n").map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </>
      );
    } else {
      return m.content;
    }
  };

  return (
    <div
      key={message.id}
      className={`${
        message.role === "user" && theme.colorScheme === "dark"
          ? "bg-blue-600"
          : message.role === "user"
          ? " bg-sky-200"
          : theme.colorScheme === "dark"
          ? "bg-gray-700"
          : "bg-gray-200"
      } relative px-6 py-10 sm:px-12`}
    >
      <div className="flex items-center space-x-4 ">
        <Image
          src={imageSrc}
          alt={`${message.role === "user" ? "user" : "a i"} image`}
          width={30}
          height={30}
          className="self-start rounded-md"
        />
        <div>
          {message.role === "user" ? (
            <p className="whitespace-pre-line">{message.content}</p>
          ) : message.role === "assistant" ? (
            <>
              <div className="absolute right-3 top-3 flex items-center space-x-2">
                {audioPaused ? (
                  <ActionIcon
                    loading={getAudio.isLoading}
                    disabled={isLoadingResponse}
                    onClick={() =>
                      getAudio.mutate({
                        text: message.content,
                        locale: i18n?.language || "en",
                      })
                    }
                    aria-label="text to speech"
                  >
                    <IconVolume />
                  </ActionIcon>
                ) : (
                  !audioPaused && (
                    <ActionIcon
                      onClick={() => {
                        setAudioPaused(true);
                        audioRef.current?.pause();
                      }}
                      aria-label="stop text to speech"
                    >
                      <IconPlayerStopFilled />
                    </ActionIcon>
                  )
                )}

                {showBraille && <Braille message={message.content} />}
                <audio ref={audioRef}></audio>
              </div>
              {message.content.split("```").map((text, index) =>
                index % 2 === 0 ? (
                  <p className="whitespace-pre-line" key={index}>
                    {text.replace(/{"function_call".*?}}/, "")}
                  </p>
                ) : (
                  <Prism
                    key={index}
                    // @ts-ignore
                    language={text.split("\n")[0]}
                    className=""
                  >
                    {text.split("\n").slice(1).join("\n")}
                  </Prism>
                )
              )}
            </>
          ) : (
            getRenderedMessage(message)
          )}
          {file && (
            <Group
              className="w-fit rounded-md bg-neutral-700 px-2 py-1 "
              position="center"
            >
              <span>{file.name}</span>
              <IconFileTypePdf color="#F63F35" />
            </Group>
          )}
        </div>
      </div>
    </div>
  );
};
export default ChatMessage;

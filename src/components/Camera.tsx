import { useEffect, useRef, useState } from "react";

const Camera = () => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  function negotiate(pc: RTCPeerConnection) {
    pc.addTransceiver("video", { direction: "recvonly" });
    pc.addTransceiver("audio", { direction: "recvonly" });
    return pc
      .createOffer()
      .then(function (offer) {
        return pc.setLocalDescription(offer);
      })
      .then(function () {
        // wait for ICE gathering to complete
        return new Promise<void>(function (resolve) {
          if (pc.iceGatheringState === "complete") {
            resolve();
          } else {
            function checkState() {
              if (pc.iceGatheringState === "complete") {
                pc.removeEventListener("icegatheringstatechange", checkState);
                resolve();
              }
            }
            pc.addEventListener("icegatheringstatechange", checkState);
          }
        });
      })
      .then(function () {
        const offer = pc.localDescription;
        return fetch("/offer", {
          body: JSON.stringify({
            sdp: offer?.sdp,
            type: offer?.type,
          }),
          headers: {
            "Content-Type": "application/json",
          },
          method: "POST",
        });
      })
      .then(function (response) {
        return response.json();
      })
      .then(function (answer: RTCSessionDescriptionInit) {
        return pc.setRemoteDescription(answer);
      })
      .catch(function (e) {
        console.log(e, "error");
      });
  }

  function start(pc: RTCPeerConnection) {
    // connect audio / video
    pc.addEventListener("track", function (evt) {
      if (evt.track.kind == "video") {
        //@ts-ignore
        videoRef.current.srcObject = evt.streams[0];
      }
    });

    const res = negotiate(pc);

    console.log("negres", res);
  }

  useEffect(() => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;

    const pc = new RTCPeerConnection();

    start(pc);

    void navigator.mediaDevices
      .getUserMedia({ video: true, audio: true })
      .then((currentStream) => {
        setStream(currentStream);
        if (videoRef.current) {
          videoRef.current.srcObject = currentStream;
        }
      });

    return () => {
      pc.close();
    };
  }, [videoRef, start]);
  return (
    <div>
      {/* <video className="h-24 w-24" ref={videoRef} autoPlay muted playsInline /> */}
    </div>
  );
};
export default Camera;

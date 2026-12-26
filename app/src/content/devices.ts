export const devices = {
  scan: "Scan this QR code with your new device.",
  typeAt: (host: string) => `Or open ${host} on the new device and type this code.`,
  qr: "QR code to link a device",
  letters: (spelled: string) => `Code: ${spelled}`,
  newLetters: (spelled: string) => `The new code is ${spelled}.`,
  time: "Time until a new code",
  minutesLeft: (minutes: number) => `New code in ${minutes} minutes`,
  secondsLeft: (seconds: number) =>
    `New code in ${seconds} ${seconds === 1 ? "second" : "seconds"}`,
  theCode: "the code",
  offlineBody: "Connect to the internet to get a code.",
};

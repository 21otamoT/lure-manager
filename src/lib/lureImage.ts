import minnowImage from "../assets/img/minow.jpeg";
import crankbaitImage from "../assets/img/crunkbait.jpeg";
import vibrationImage from "../assets/img/vibration.jpeg";
import topwaterImage from "../assets/img/pencilbait.jpeg";
import wormImage from "../assets/img/warm.jpeg";
import spinnerbaitImage from "../assets/img/spinerbait.jpeg";
import buzzbaitImage from "../assets/img/bazbait.jpeg";
import rubberJigImage from "../assets/img/raburjig.jpeg";
import spoonImage from "../assets/img/spoon.jpeg";
import metalJigImage from "../assets/img/metaljig.jpeg";
import egiImage from "../assets/img/egi.jpeg";

export const TYPE_IMAGE: Record<string, string> = {
  ミノー: minnowImage,
  クランクベイト: crankbaitImage,
  バイブレーション: vibrationImage,
  トップウォーター: topwaterImage,
  ワーム: wormImage,
  スピナーベイト: spinnerbaitImage,
  バズベイト: buzzbaitImage,
  ラバージグ: rubberJigImage,
  スモラバ: rubberJigImage,
  スプーン: spoonImage,
  メタルジグ: metalJigImage,
  エギ: egiImage,
} as const;

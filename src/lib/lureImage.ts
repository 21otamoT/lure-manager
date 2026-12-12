import minnowImage from "../resources/img/minow.jpeg";
import crankbaitImage from "../resources/img/crunkbait.jpeg";
import vibrationImage from "../resources/img/vibration.jpeg";
import topwaterImage from "../resources/img/pencilbait.jpeg";
import wormImage from "../resources/img/warm.jpeg";
import spinnerbaitImage from "../resources/img/spinerbait.jpeg";
import buzzbaitImage from "../resources/img/bazbait.jpeg";
import rubberJigImage from "../resources/img/raburjig.jpeg";
import spoonImage from "../resources/img/spoon.jpeg";
import metalJigImage from "../resources/img/metaljig.jpeg";
import egiImage from "../resources/img/egi.jpeg";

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

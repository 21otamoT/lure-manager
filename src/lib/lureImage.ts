import minnowImage from "/img/minow.jpeg";
import crankbaitImage from "/img/crunkbait.jpeg";
import vibrationImage from "/img/vibration.jpeg";
import topwaterImage from "/img/pencilbait.jpeg";
import wormImage from "/img/warm.jpeg";
import spinnerbaitImage from "/img/spinerbait.jpeg";
import buzzbaitImage from "/img/bazbait.jpeg";
import rubberJigImage from "/img/raburjig.jpeg";
import spoonImage from "/img/spoon.jpeg";
import metalJigImage from "/img/metaljig.jpeg";
import egiImage from "/img/egi.jpeg";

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

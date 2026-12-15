// Six self-play checkpoints followed by nine hand-tuned October profiles.
const CWStrategy = {
  shtan: {"face":0.68927,"control":1.18987,"life":1.05276,"hand":3.02079,"finish":0.38341,"develop":1.13609,"gear":1.18281,"vsArmor":0.9907},
  soggoth: {"face":0.47449,"control":1.21155,"life":0.87321,"hand":2.6038,"finish":0.76374,"develop":1.12925,"gear":0.97936,"vsArmor":0.55381},
  cthun: {"face":0.43065,"control":1.20977,"life":0.56554,"hand":1.62953,"finish":1.0077,"develop":1.16777,"gear":1.00284,"vsArmor":0.90466},
  shaman: {"face":0.52012,"control":1.10742,"life":0.52617,"hand":3.21743,"finish":0.9138,"develop":0.95346,"gear":1.28195,"vsArmor":0.72063},
  druid: {"face":0.83756,"control":1.09192,"life":0.39465,"hand":2.26765,"finish":1.15329,"develop":0.9736,"gear":1.46161,"vsArmor":1.01885},
  hunter: {"face":0.78659,"control":0.889,"life":0.51128,"hand":2.0336,"finish":0.48242,"develop":1.23456,"gear":0.99096,"vsArmor":0.78598},
  freeze: {"face":0.93,"control":1.08,"life":0.88,"hand":2.95,"finish":1.05,"develop":0.82,"gear":0.8,"vsArmor":0.86},
  tempo: {"face":0.99,"control":1.02,"life":0.52,"hand":1.94,"finish":0.92,"develop":1.22,"gear":0.9,"vsArmor":1.05},
  rogue: {"face":0.85,"control":1.07,"life":0.59,"hand":2.72,"finish":0.92,"develop":1.1,"gear":1.14,"vsArmor":1.04},
  warlock: {"face":0.98,"control":0.97,"life":0.45,"hand":1.95,"finish":0.76,"develop":1.38,"gear":0.88,"vsArmor":1.1},
  nzoth: {"face":0.61,"control":1.22,"life":0.87,"hand":2.3,"finish":0.57,"develop":1.1,"gear":1.09,"vsArmor":0.77},
  paladin: {"face":0.65,"control":1.19,"life":0.88,"hand":2.38,"finish":0.93,"develop":1.01,"gear":1.08,"vsArmor":0.92},
  dragon: {"face":1.12,"control":1.01,"life":0.55,"hand":1.9,"finish":0.92,"develop":1.2,"gear":1.24,"vsArmor":1.1},
  token: {"face":0.96,"control":1.06,"life":0.55,"hand":2.22,"finish":0.93,"develop":1.36,"gear":0.96,"vsArmor":1.08},
  face: {"face":1.61,"control":0.76,"life":0.38,"hand":1.65,"finish":1.2,"develop":1.08,"gear":1.3,"vsArmor":1.16}
};
// SilverName's list shares the Malygos Druid checkpoint.
CWStrategy.yogg = CWStrategy.druid;

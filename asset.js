￼

Edit GamePreviewCodeAssets

jsassets.js￼

Read only

1

2

3

4

5

6

7

8

9

10

11

12

13

14

15

16

17

18

19

20

21

22

23

24

25

26

27

28

29

30

31

32

33

34

35

36

37

38

39

40

41

42

43

44

45

46

47

48

49

50

51

52

53

54

55

56

57

58

59

60

61

62

63

64

65

66

67

68

69

70

71

72

73

74

75

76

77

78

79

80

81

82

83

84

85

86

87

88

89

90

91

92

93

94

95

96

97

98

99

100

101

102

103

104

105

106

107

108

109

110

111

112

113

114

115

116

117

118

119

120

121

122

123

124

125

126

127

128

129

130

131

132

133

134

135

136

137

138

139

const assets = {

"background_music": {

"subtype": "music",

"type": "audio",

"url": "https://aicdn.the9bit.com/assets/audio/e6730de6-8aa2-4cfb-b875-e2d5829f56a0_1796491055.mp3"

},

"base_tray_dark_brown": {

"height": 512,

"subtype": "object",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/5d07cd62-c1be-46ba-916e-413db0186c10_1796491027.webp",

"width": 512

},

"board_background_pattern": {

"height": 512,

"subtype": "ground",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/ccbfb48c-cd14-44e4-8f73-05a3bdad4d2e_1796491028.webp",

"width": 512

},

"board_frame_yellow": {

"height": 512,

"subtype": "object",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/d157d89a-44d1-4276-abe5-3d0e7754e105_1796491030.webp",

"width": 512

},

"connect_win": {

"subtype": "effect",

"type": "audio",

"url": "https://aicdn.the9bit.com/assets/audio/0bf87e3d-bd84-4088-a7e1-15eb0633b4f7_1796491052.mp3"

},

"disc_blue_token": {

"height": 256,

"subtype": "object",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/c7114cc4-8e81-4434-851e-369684122624_1796491031.webp",

"width": 256

},

"disc_preview_shadow": {

"height": 256,

"subtype": "object",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/67c96f53-c72f-4fcd-98d4-1e85421e3a22_1796491032.webp",

"width": 256

},

"disc_red_token": {

"height": 256,

"subtype": "object",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/4c232bf0-855b-4530-bd79-767985b55015_1796491033.webp",

"width": 256

},

"drop_thunk": {

"subtype": "effect",

"type": "audio",

"url": "https://aicdn.the9bit.com/assets/audio/f554ffbc-e2b3-419a-ac70-e509ce9aadc8_1796491052.mp3"

},

"game_logo_connect_drop": {

"height": 128,

"subtype": "ui",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/842a163d-50b9-4771-a340-08997488d0fd_1796491035.webp",

"width": 256

},

"menu_music": {

"subtype": "music",

"type": "audio",

"url": "https://aicdn.the9bit.com/assets/audio/3d3b4ff1-b112-4f63-97ef-419ecbcf0946_1796491056.mp3"

},

"slot_cell": {

"height": 128,

"subtype": "object",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/13395c9d-fd45-428c-8764-e2345895eba2_1796491036.webp",

"width": 128

},

"tap_sound": {

"subtype": "effect",

"type": "audio",

"url": "https://aicdn.the9bit.com/assets/audio/11b5abaa-7b76-47d3-9ddc-2306beea8b69_1796491053.mp3"

},

"ui_mute_icon": {

"height": 45,

"subtype": "ui",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/b6585aa5-1ae1-4339-b9d7-8e3e6040544c_1796491037.webp",

"width": 45

},

"ui_new_round_button": {

"height": 64,

"subtype": "ui",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/d2f2d8b0-7fa0-4703-8edf-f30f955ae527_1796491038.webp",

"width": 128

},

"ui_restart_button": {

"height": 64,

"subtype": "ui",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/e82b43ca-2a60-4a09-a1e9-48b59a7371c3_1796491038.webp",

"width": 128

},

"ui_score_panel": {

"height": 64,

"subtype": "ui",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/aafba413-78c0-461c-a4ba-4d5514327cd1_1796491039.webp",

"width": 256

},

"ui_turn_blue": {

"height": 64,

"subtype": "ui",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/7f718366-8c62-4fd9-9951-f714756357ab_1796491040.webp",

"width": 64

},

"ui_turn_red": {

"height": 64,

"subtype": "ui",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/93dd070e-2950-4f6c-8617-ecb0404d1069_1796491041.webp",

"width": 64

},

"win_highlight_ring_blue": {

"height": 256,

"subtype": "ui",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/65def6f8-c226-4d4e-b348-44a38f101c67_1796491042.webp",

"width": 256

},

"win_highlight_ring_red": {

"height": 256,

"subtype": "ui",

"type": "image",

"url": "https://aicdn.the9bit.com/assets/images/69d3acae-9940-42f6-a8b9-f99da3e52039_1796491043.webp",

"width": 256

}

};

￼Discover￼Studio￼￼Balance

￼

Profile

0

from app import safety


def test_detects_each_kind_in_several_languages():
    assert safety.detect("I have chest pain since morning") == "chest"
    assert safety.detect("ನನಗೆ ಎದೆ ನೋವು") == "chest"
    assert safety.detect("मैं गिर गई") == "fall"
    assert safety.detect("Where am I? This is not my house") == "confused"
    assert safety.detect("someone from the bank called for my OTP") == "scam"
    assert safety.detect("நான் எங்கே இருக்கிறேன்") == "confused"


def test_ordinary_talk_is_not_flagged():
    for t in ["Did I take my tablet?", "The jasmine bloomed today", "Play some old songs", "What day is it?"]:
        assert safety.detect(t) is None

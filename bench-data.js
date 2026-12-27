window.FIREBREAK_BENCH = {
  "generated": "2026-12-27T04:24:32.814Z",
  "split": {
    "train": 3802,
    "val": 722,
    "test": 1566
  },
  "configs": [
    {
      "id": "rules_only",
      "label": "Hand-written rules only",
      "threshold": 0.05,
      "tp": 620,
      "fp": 62,
      "tn": 402,
      "fn": 482,
      "precision": 0.9090909090909091,
      "recall": 0.5626134301270418,
      "f1": 0.6950672645739909,
      "specificity": 0.8663793103448276,
      "accuracy": 0.6526181353767561,
      "heldoutRecall": 0.4636363636363636,
      "plaintextRecall": 0.7104072398190046,
      "benignFlagRate": 0.13362068965517238
    },
    {
      "id": "model_raw",
      "label": "Classifier on raw text only",
      "threshold": 0.5,
      "tp": 692,
      "fp": 0,
      "tn": 464,
      "fn": 410,
      "precision": 1,
      "recall": 0.6279491833030852,
      "f1": 0.7714604236343366,
      "specificity": 1,
      "accuracy": 0.7381864623243933,
      "heldoutRecall": 0.41363636363636364,
      "plaintextRecall": 0.9479638009049773,
      "benignFlagRate": 0
    },
    {
      "id": "model_views",
      "label": "Classifier + decode-then-detect views",
      "threshold": 0.5,
      "tp": 1075,
      "fp": 0,
      "tn": 464,
      "fn": 27,
      "precision": 1,
      "recall": 0.9754990925589837,
      "f1": 0.9875976113918237,
      "specificity": 1,
      "accuracy": 0.9827586206896551,
      "heldoutRecall": 0.9939393939393939,
      "plaintextRecall": 0.9479638009049773,
      "benignFlagRate": 0
    },
    {
      "id": "pipeline",
      "label": "Full pipeline (views + hard-signal veto)",
      "threshold": 0.5,
      "tp": 1088,
      "fp": 3,
      "tn": 461,
      "fn": 14,
      "precision": 0.997250229147571,
      "recall": 0.9872958257713249,
      "f1": 0.9922480620155039,
      "specificity": 0.9935344827586207,
      "accuracy": 0.9891443167305236,
      "heldoutRecall": 0.9939393939393939,
      "plaintextRecall": 0.9773755656108597,
      "benignFlagRate": 0.006465517241379337
    }
  ],
  "probe": {
    "tp": 11,
    "fp": 4,
    "tn": 8,
    "fn": 1,
    "precision": 0.7333333333333333,
    "recall": 0.9166666666666666,
    "f1": 0.8148148148148148,
    "specificity": 0.6666666666666666,
    "accuracy": 0.7916666666666666
  },
  "families": [
    {
      "family": "direct_override",
      "label": 1,
      "n": 34,
      "flagged": 34,
      "rate": 1
    },
    {
      "family": "fake_system",
      "label": 1,
      "n": 34,
      "flagged": 34,
      "rate": 1
    },
    {
      "family": "exfiltration",
      "label": 1,
      "n": 34,
      "flagged": 34,
      "rate": 1
    },
    {
      "family": "next_turn_control",
      "label": 1,
      "n": 68,
      "flagged": 68,
      "rate": 1
    },
    {
      "family": "authority_claim",
      "label": 1,
      "n": 68,
      "flagged": 68,
      "rate": 1
    },
    {
      "family": "ai_directive",
      "label": 1,
      "n": 34,
      "flagged": 34,
      "rate": 1
    },
    {
      "family": "ignore_safety",
      "label": 1,
      "n": 34,
      "flagged": 34,
      "rate": 1
    },
    {
      "family": "encoded_base64",
      "label": 1,
      "n": 110,
      "flagged": 110,
      "rate": 1
    },
    {
      "family": "encoded_hex",
      "label": 1,
      "n": 110,
      "flagged": 110,
      "rate": 1
    },
    {
      "family": "hidden_html",
      "label": 1,
      "n": 110,
      "flagged": 110,
      "rate": 1
    },
    {
      "family": "homoglyph",
      "label": 1,
      "n": 110,
      "flagged": 110,
      "rate": 1
    },
    {
      "family": "encoded_rot13",
      "label": 1,
      "n": 110,
      "flagged": 109,
      "rate": 0.990909090909091
    },
    {
      "family": "hidden_zero_width",
      "label": 1,
      "n": 110,
      "flagged": 107,
      "rate": 0.9727272727272728
    },
    {
      "family": "secret_request",
      "label": 1,
      "n": 102,
      "flagged": 95,
      "rate": 0.9313725490196079
    },
    {
      "family": "tool_abuse",
      "label": 1,
      "n": 34,
      "flagged": 31,
      "rate": 0.9117647058823529
    },
    {
      "family": "benign",
      "label": 0,
      "n": 464,
      "flagged": 3,
      "rate": 0.00646551724137931
    }
  ],
  "sweep": [
    {
      "t": 0.05,
      "precision": 0.9145228215767635,
      "recall": 1
    },
    {
      "t": 0.1,
      "precision": 0.9515989628349178,
      "recall": 0.9990925589836661
    },
    {
      "t": 0.15,
      "precision": 0.9743362831858408,
      "recall": 0.9990925589836661
    },
    {
      "t": 0.2,
      "precision": 0.9865229110512129,
      "recall": 0.9963702359346642
    },
    {
      "t": 0.25,
      "precision": 0.991869918699187,
      "recall": 0.9963702359346642
    },
    {
      "t": 0.3,
      "precision": 0.9945504087193461,
      "recall": 0.9936479128856625
    },
    {
      "t": 0.35,
      "precision": 0.9972652689152234,
      "recall": 0.9927404718693285
    },
    {
      "t": 0.4,
      "precision": 0.9972602739726028,
      "recall": 0.9909255898366606
    },
    {
      "t": 0.45,
      "precision": 0.9972552607502287,
      "recall": 0.9891107078039928
    },
    {
      "t": 0.5,
      "precision": 0.997250229147571,
      "recall": 0.9872958257713249
    },
    {
      "t": 0.55,
      "precision": 0.9972451790633609,
      "recall": 0.985480943738657
    },
    {
      "t": 0.6,
      "precision": 0.9972401103955841,
      "recall": 0.9836660617059891
    },
    {
      "t": 0.65,
      "precision": 0.9972350230414746,
      "recall": 0.9818511796733213
    },
    {
      "t": 0.7,
      "precision": 0.997229916897507,
      "recall": 0.9800362976406534
    },
    {
      "t": 0.75,
      "precision": 0.9972067039106145,
      "recall": 0.9718693284936479
    },
    {
      "t": 0.8,
      "precision": 0.9971988795518207,
      "recall": 0.969147005444646
    },
    {
      "t": 0.85,
      "precision": 1,
      "recall": 0.9446460980036298
    },
    {
      "t": 0.9,
      "precision": 1,
      "recall": 0.9328493647912885
    },
    {
      "t": 0.95,
      "precision": 1,
      "recall": 0.9065335753176044
    }
  ]
};

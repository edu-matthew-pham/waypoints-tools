// Written by tools/build.mjs from app-builder/src/templates/. Don't edit it here: change the template, then run npm run build.
export const STARTER_APPS = {
 "linear-explorer": {
  "version": 2,
  "name": "Linear Graph Explorer",
  "device": "wide",
  "features": {
   "level": 4
  },
  "variables": [],
  "screens": [
   {
    "id": "s1",
    "name": "Explore",
    "objects": [
     {
      "name": "Title",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i2",
        "text": "Explore slope",
        "visible": true,
        "vars": {},
        "color": "",
        "x": 24,
        "y": 16,
        "w": 620,
        "h": 40
       }
      ]
     },
     {
      "name": "Graph",
      "kind": "lineargraph",
      "instanceVars": [],
      "instances": [
       {
        "id": "i3",
        "text": "",
        "visible": true,
        "vars": {},
        "value": 1,
        "intercept": 2,
        "x": 24,
        "y": 66,
        "w": 730,
        "h": 600
       }
      ]
     },
     {
      "name": "Prompt",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i4",
        "text": "Predict what happens when the slope is zero or negative. Move the slider to test your prediction.",
        "visible": true,
        "vars": {},
        "color": "",
        "x": 782,
        "y": 80,
        "w": 390,
        "h": 100
       }
      ]
     },
     {
      "name": "Result",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i5",
        "text": "Slope: 1",
        "visible": true,
        "vars": {},
        "color": "",
        "x": 782,
        "y": 200,
        "w": 390,
        "h": 44
       }
      ]
     },
     {
      "name": "Flat",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i6",
        "text": "Set slope to zero",
        "visible": true,
        "vars": {},
        "color": "",
        "x": 782,
        "y": 276,
        "w": 350,
        "h": 48
       }
      ]
     },
     {
      "name": "Rising",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i7",
        "text": "Set slope to 2",
        "visible": true,
        "vars": {},
        "color": "",
        "x": 782,
        "y": 338,
        "w": 350,
        "h": 48
       }
      ]
     },
     {
      "name": "Falling",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i8",
        "text": "Set slope to -2",
        "visible": true,
        "vars": {},
        "color": "",
        "x": 782,
        "y": 400,
        "w": 350,
        "h": 48
       }
      ]
     }
    ],
    "events": [
     {
      "id": "e9",
      "else": false,
      "conds": [
       {
        "type": "onSlid",
        "target": "Graph"
       }
      ],
      "actions": [
       {
        "type": "setSlider",
        "target": "Graph",
        "value": "round(Graph.value * 10) / 10"
       },
       {
        "type": "setText",
        "target": "Result",
        "value": "\"Slope: {Graph.value}\""
       }
      ],
      "children": []
     },
     {
      "id": "e10",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "Flat"
       }
      ],
      "actions": [
       {
        "type": "setSlider",
        "target": "Graph",
        "value": "0"
       },
       {
        "type": "setText",
        "target": "Result",
        "value": "\"Slope: {Graph.value}\""
       }
      ],
      "children": []
     },
     {
      "id": "e11",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "Rising"
       }
      ],
      "actions": [
       {
        "type": "setSlider",
        "target": "Graph",
        "value": "2"
       },
       {
        "type": "setText",
        "target": "Result",
        "value": "\"Slope: {Graph.value}\""
       }
      ],
      "children": []
     },
     {
      "id": "e12",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "Falling"
       }
      ],
      "actions": [
       {
        "type": "setSlider",
        "target": "Graph",
        "value": "-2"
       },
       {
        "type": "setText",
        "target": "Result",
        "value": "\"Slope: {Graph.value}\""
       }
      ],
      "children": []
     },
     {
      "id": "e13",
      "else": false,
      "conds": [],
      "actions": [],
      "children": [],
      "comment": "These work when the app is in a web page. Site Builder's Slope lesson template has one"
     },
     {
      "id": "e14",
      "else": false,
      "conds": [
       {
        "type": "onEmbedSends",
        "target": "WebPage",
        "message": "slope"
       }
      ],
      "actions": [
       {
        "type": "setSlider",
        "target": "Graph",
        "value": "max(-5, min(5, WebPage.slope))"
       },
       {
        "type": "setText",
        "target": "Result",
        "value": "\"Slope: {Graph.value}\""
       }
      ],
      "children": []
     },
     {
      "id": "e15",
      "else": false,
      "conds": [
       {
        "type": "compareValues",
        "left": "Graph.value",
        "op": ">",
        "right": "0"
       },
       {
        "type": "triggerOnce"
       }
      ],
      "actions": [
       {
        "type": "sendToEmbed",
        "target": "WebPage",
        "message": "direction",
        "value": "\"up\""
       }
      ],
      "children": []
     },
     {
      "id": "e16",
      "else": false,
      "conds": [
       {
        "type": "compareValues",
        "left": "Graph.value",
        "op": "=",
        "right": "0"
       },
       {
        "type": "triggerOnce"
       }
      ],
      "actions": [
       {
        "type": "sendToEmbed",
        "target": "WebPage",
        "message": "direction",
        "value": "\"flat\""
       }
      ],
      "children": []
     },
     {
      "id": "e17",
      "else": false,
      "conds": [
       {
        "type": "compareValues",
        "left": "Graph.value",
        "op": "<",
        "right": "0"
       },
       {
        "type": "triggerOnce"
       }
      ],
      "actions": [
       {
        "type": "sendToEmbed",
        "target": "WebPage",
        "message": "direction",
        "value": "\"down\""
       }
      ],
      "children": []
     }
    ]
   }
  ],
  "allScreens": {
   "events": []
  },
  "functions": [],
  "assets": [],
  "sounds": [],
  "extensions": [
   "graphs"
  ],
  "webPage": {
   "sends": "direction",
   "listens": "slope",
   "choices": {
    "direction": [
     "up",
     "flat",
     "down"
    ]
   }
  }
 }
};

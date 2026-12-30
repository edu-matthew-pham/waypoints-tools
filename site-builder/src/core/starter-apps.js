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
      "name": "FlatButton",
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
      "name": "RisingButton",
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
      "name": "FallingButton",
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
        "target": "FlatButton"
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
        "target": "RisingButton"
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
        "target": "FallingButton"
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
  "phones": true,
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
 },
 "field-guide": {
  "version": 2,
  "name": "Field Guide",
  "device": "phone",
  "features": {
   "level": 4
  },
  "variables": [
   {
    "name": "spot",
    "value": "Creek"
   },
   {
    "name": "finds",
    "table": {
     "fields": [
      {
       "name": "name",
       "type": "text"
      },
      {
       "name": "spot",
       "type": "text"
      },
      {
       "name": "photo",
       "type": "picture"
      },
      {
       "name": "note",
       "type": "sound"
      }
     ]
    },
    "value": [
     {
      "name": "Banjo frog",
      "spot": "Creek",
      "photo": "frog",
      "note": "pop"
     },
     {
      "name": "Dragonfly",
      "spot": "Creek",
      "photo": "dragonfly",
      "note": "chime"
     },
     {
      "name": "Tree fern",
      "spot": "Fern gully",
      "photo": "fern",
      "note": "calm"
     },
     {
      "name": "Orange fungi",
      "spot": "Fern gully",
      "photo": "fungi",
      "note": "calm"
     },
     {
      "name": "Wedge-tailed eagle",
      "spot": "Lookout",
      "photo": "eagle",
      "note": "chime"
     },
     {
      "name": "Golden everlasting",
      "spot": "Lookout",
      "photo": "daisy",
      "note": "calm"
     }
    ],
    "remember": true
   }
  ],
  "screens": [
   {
    "id": "s1",
    "name": "Guide",
    "objects": [
     {
      "name": "Title",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i2",
        "text": "Field Guide",
        "visible": true,
        "vars": {},
        "color": "",
        "x": 16,
        "y": 12,
        "w": 358,
        "h": 30
       }
      ]
     },
     {
      "name": "ModeTabs",
      "kind": "tabs",
      "instanceVars": [],
      "instances": [
       {
        "id": "i3",
        "text": "",
        "visible": true,
        "vars": {},
        "tabs": "Gallery, New find",
        "value": "Gallery",
        "index": 0,
        "layout": "column",
        "gap": 10,
        "padding": 10,
        "align": "stretch",
        "scroll": false,
        "x": 16,
        "y": 48,
        "w": 358,
        "h": 636
       }
      ]
     },
     {
      "name": "FindCards",
      "kind": "repeater",
      "instanceVars": [],
      "instances": [
       {
        "id": "i4",
        "text": "",
        "visible": true,
        "vars": {},
        "source": "finds",
        "titleField": "name",
        "bodyField": "spot",
        "pictureField": "photo",
        "colourField": "",
        "layout": "stack",
        "cols": 2,
        "search": false,
        "w": 338,
        "h": 280,
        "tab": "Gallery",
        "fill": true,
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "SelectedRow",
      "kind": "container",
      "instanceVars": [],
      "instances": [
       {
        "id": "i5",
        "text": "",
        "visible": true,
        "vars": {},
        "layout": "row",
        "gap": 10,
        "padding": 0,
        "align": "center",
        "justify": "start",
        "wrap": false,
        "scroll": false,
        "color": "",
        "border": false,
        "popup": false,
        "w": 338,
        "h": 96,
        "tab": "Gallery",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "SelectedPicture",
      "kind": "image",
      "instanceVars": [],
      "instances": [
       {
        "id": "i6",
        "text": "",
        "visible": true,
        "vars": {},
        "image": "frog",
        "w": 96,
        "h": 96,
        "parent": "i5",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "SelectedTitle",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i7",
        "text": "Banjo frog, Creek",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 232,
        "h": 88,
        "fill": true,
        "parent": "i5",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "SelectedSound",
      "kind": "sound",
      "instanceVars": [],
      "instances": [
       {
        "id": "i8",
        "text": "",
        "visible": true,
        "vars": {},
        "sound": "pop",
        "player": true,
        "w": 338,
        "h": 52,
        "tab": "Gallery",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "Tip",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i9",
        "text": "Tap any card to view its picture and play its note, or switch to New find.",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 338,
        "h": 48,
        "tab": "Gallery",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "MediaRow",
      "kind": "container",
      "instanceVars": [],
      "instances": [
       {
        "id": "i10",
        "text": "",
        "visible": true,
        "vars": {},
        "layout": "row",
        "gap": 10,
        "padding": 0,
        "align": "stretch",
        "justify": "start",
        "wrap": false,
        "scroll": false,
        "color": "",
        "border": false,
        "popup": false,
        "w": 338,
        "h": 130,
        "tab": "New find",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "Camera",
      "kind": "photo",
      "instanceVars": [],
      "instances": [
       {
        "id": "i11",
        "text": "",
        "visible": true,
        "vars": {},
        "shutter": true,
        "w": 164,
        "h": 130,
        "fill": true,
        "parent": "i10",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "Pad",
      "kind": "drawing",
      "instanceVars": [],
      "instances": [
       {
        "id": "i12",
        "text": "",
        "visible": true,
        "vars": {},
        "color": "#222222",
        "pen": 4,
        "background": "",
        "w": 164,
        "h": 130,
        "fill": true,
        "parent": "i10",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "MediaButtons",
      "kind": "container",
      "instanceVars": [],
      "instances": [
       {
        "id": "i13",
        "text": "",
        "visible": true,
        "vars": {},
        "layout": "row",
        "gap": 10,
        "padding": 0,
        "align": "stretch",
        "justify": "start",
        "wrap": false,
        "scroll": false,
        "color": "",
        "border": false,
        "popup": false,
        "w": 338,
        "h": 36,
        "tab": "New find",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "UsePhotoButton",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i14",
        "text": "Draw on photo",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 164,
        "h": 36,
        "fill": true,
        "parent": "i13",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "ClearPadButton",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i15",
        "text": "Clear",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 164,
        "h": 36,
        "fill": true,
        "parent": "i13",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "Mic",
      "kind": "recorder",
      "instanceVars": [],
      "instances": [
       {
        "id": "i16",
        "text": "",
        "visible": true,
        "vars": {},
        "w": 338,
        "h": 104,
        "tab": "New find",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "FindNameInput",
      "kind": "input",
      "instanceVars": [],
      "instances": [
       {
        "id": "i17",
        "text": "",
        "visible": true,
        "vars": {},
        "w": 338,
        "h": 40,
        "tab": "New find",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "FindSpotInput",
      "kind": "input",
      "instanceVars": [],
      "instances": [
       {
        "id": "i18",
        "text": "",
        "visible": true,
        "vars": {},
        "w": 338,
        "h": 40,
        "tab": "New find",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "SaveFindButton",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i19",
        "text": "Save find",
        "visible": true,
        "vars": {},
        "color": "#2fa36b",
        "w": 338,
        "h": 46,
        "tab": "New find",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "SaveMessage",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i20",
        "text": "Name + spot, optional photo, drawing or voice note.",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 338,
        "h": 46,
        "tab": "New find",
        "parent": "i3",
        "x": 0,
        "y": 0
       }
      ]
     }
    ],
    "events": [
     {
      "id": "e21",
      "else": false,
      "conds": [
       {
        "type": "onStart"
       }
      ],
      "actions": [
       {
        "type": "setText",
        "target": "SelectedTitle",
        "value": "\"{finds[0].name}, {finds[0].spot}\""
       },
       {
        "type": "setImageFrom",
        "target": "SelectedPicture",
        "value": "finds[0].photo"
       },
       {
        "type": "setSoundNamed",
        "target": "SelectedSound",
        "name": "finds[0].note"
       }
      ],
      "children": []
     },
     {
      "id": "e22",
      "else": false,
      "conds": [
       {
        "type": "onItemClicked",
        "target": "FindCards"
       }
      ],
      "actions": [
       {
        "type": "setText",
        "target": "SelectedTitle",
        "value": "\"{FindCards.clickedItem.name}, {FindCards.clickedItem.spot}\""
       },
       {
        "type": "setImageFrom",
        "target": "SelectedPicture",
        "value": "FindCards.clickedItem.photo"
       },
       {
        "type": "setSoundNamed",
        "target": "SelectedSound",
        "name": "FindCards.clickedItem.note"
       },
       {
        "type": "playSound",
        "target": "SelectedSound"
       },
       {
        "type": "setVar",
        "var": "spot",
        "value": "FindCards.clickedItem.spot"
       },
       {
        "type": "sendToEmbed",
        "target": "WebPage",
        "message": "spot",
        "value": "spot"
       }
      ],
      "children": []
     },
     {
      "id": "e23",
      "else": false,
      "conds": [],
      "actions": [],
      "children": [],
      "comment": "These work when the app is in a web page: a place shows its own finds, and \"all\" shows them all."
     },
     {
      "id": "e24",
      "else": false,
      "conds": [],
      "actions": [],
      "children": [],
      "comment": "Site Builder's Nature trail template has one"
     },
     {
      "id": "e25",
      "else": false,
      "conds": [
       {
        "type": "onEmbedSends",
        "target": "WebPage",
        "message": "place"
       }
      ],
      "actions": [
       {
        "type": "setTab",
        "target": "ModeTabs",
        "value": "\"Gallery\""
       }
      ],
      "children": [
       {
        "id": "e26",
        "else": false,
        "conds": [
         {
          "type": "compareValues",
          "left": "WebPage.place",
          "op": "=",
          "right": "\"all\""
         }
        ],
        "actions": [
         {
          "type": "filterView",
          "target": "FindCards",
          "field": "\"spot\"",
          "op": "=",
          "value": "\"\""
         }
        ],
        "children": []
       },
       {
        "id": "e27",
        "else": true,
        "conds": [],
        "actions": [
         {
          "type": "filterView",
          "target": "FindCards",
          "field": "\"spot\"",
          "op": "=",
          "value": "WebPage.place"
         }
        ],
        "children": []
       },
       {
        "id": "e28",
        "else": false,
        "conds": [
         {
          "type": "forEachRow",
          "table": "finds"
         },
         {
          "type": "compareValues",
          "left": "row.spot",
          "op": "=",
          "right": "WebPage.place"
         },
         {
          "type": "compareVar",
          "var": "spot",
          "op": "≠",
          "value": "WebPage.place"
         }
        ],
        "actions": [
         {
          "type": "setText",
          "target": "SelectedTitle",
          "value": "\"{row.name}, {row.spot}\""
         },
         {
          "type": "setImageFrom",
          "target": "SelectedPicture",
          "value": "row.photo"
         },
         {
          "type": "setSoundNamed",
          "target": "SelectedSound",
          "name": "row.note"
         },
         {
          "type": "setVar",
          "var": "spot",
          "value": "row.spot"
         },
         {
          "type": "sendToEmbed",
          "target": "WebPage",
          "message": "spot",
          "value": "spot"
         }
        ],
        "children": []
       }
      ]
     },
     {
      "id": "e29",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "UsePhotoButton"
       }
      ],
      "actions": [],
      "children": [
       {
        "id": "e30",
        "else": false,
        "conds": [
         {
          "type": "compareValues",
          "left": "Camera.picture",
          "op": "≠",
          "right": "\"\""
         }
        ],
        "actions": [
         {
          "type": "setDrawingBackground",
          "target": "Pad",
          "value": "Camera.picture"
         },
         {
          "type": "setText",
          "target": "SaveMessage",
          "value": "\"Photo copied onto the drawing pad!\""
         }
        ],
        "children": []
       },
       {
        "id": "e31",
        "else": true,
        "conds": [],
        "actions": [
         {
          "type": "setText",
          "target": "SaveMessage",
          "value": "\"Take or choose a photo first.\""
         }
        ],
        "children": []
       }
      ]
     },
     {
      "id": "e32",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "ClearPadButton"
       }
      ],
      "actions": [
       {
        "type": "clearDrawing",
        "target": "Pad"
       },
       {
        "type": "setDrawingBackground",
        "target": "Pad",
        "value": "\"\""
       }
      ],
      "children": []
     },
     {
      "id": "e33",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "SaveFindButton"
       }
      ],
      "actions": [],
      "children": [
       {
        "id": "e34",
        "else": false,
        "conds": [
         {
          "type": "compareText",
          "target": "FindNameInput",
          "op": "≠",
          "value": "\"\""
         }
        ],
        "actions": [
         {
          "type": "tableAdd",
          "table": "finds",
          "values": {
           "name": "FindNameInput.text",
           "spot": "if(FindSpotInput.text != \"\", FindSpotInput.text, \"Field\")",
           "photo": "if(Pad.lines > 0, Pad.picture, if(Camera.picture != \"\", Camera.picture, Pictures.star))",
           "note": "if(Mic.sound != \"\", Mic.sound, Sounds.chime)"
          }
         },
         {
          "type": "setText",
          "target": "FindNameInput",
          "value": "\"\""
         },
         {
          "type": "setText",
          "target": "FindSpotInput",
          "value": "\"\""
         },
         {
          "type": "clearDrawing",
          "target": "Pad"
         },
         {
          "type": "setDrawingBackground",
          "target": "Pad",
          "value": "\"\""
         },
         {
          "type": "setText",
          "target": "SaveMessage",
          "value": "\"Saved to gallery!\""
         },
         {
          "type": "filterView",
          "target": "FindCards",
          "field": "\"spot\"",
          "op": "=",
          "value": "\"\""
         },
         {
          "type": "setTab",
          "target": "ModeTabs",
          "value": "\"Gallery\""
         }
        ],
        "children": []
       },
       {
        "id": "e35",
        "else": true,
        "conds": [],
        "actions": [
         {
          "type": "setText",
          "target": "SaveMessage",
          "value": "\"Give your find a name first.\""
         }
        ],
        "children": []
       }
      ]
     }
    ]
   }
  ],
  "allScreens": {
   "events": []
  },
  "functions": [],
  "assets": [
   {
    "name": "frog",
    "data": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20120%22%20width%3D%22480%22%20height%3D%22240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22120%22%20fill%3D%22%23cfe3df%22%2F%3E%3Cpath%20d%3D%22M0%2078Q60%2070%20120%2078T240%2076V120H0Z%22%20fill%3D%22%238fb9b8%22%2F%3E%3Cpath%20d%3D%22M20%2098h44M178%2092h40M160%20108h34%22%20stroke%3D%22%23d9ebe8%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3Cellipse%20cx%3D%22120%22%20cy%3D%2292%22%20rx%3D%2272%22%20ry%3D%2213%22%20fill%3D%22%235f8f5a%22%2F%3E%3Cpath%20d%3D%22M72%2088Q58%2062%2084%2062Q96%2034%20126%2038Q166%2044%20168%2072Q184%2072%20176%2090Z%22%20fill%3D%22%237a6a45%22%2F%3E%3Cpath%20d%3D%22M84%2086Q90%2066%20120%2068Q150%2070%20158%2088Z%22%20fill%3D%22%23c9b77e%22%2F%3E%3Cpath%20d%3D%22M168%2088Q150%2060%20138%2088Z%22%20fill%3D%22%236a5b3a%22%2F%3E%3Ccircle%20cx%3D%2298%22%20cy%3D%2242%22%20r%3D%2210%22%20fill%3D%22%237a6a45%22%2F%3E%3Ccircle%20cx%3D%2298%22%20cy%3D%2242%22%20r%3D%226%22%20fill%3D%22%23e6c34a%22%2F%3E%3Ccircle%20cx%3D%2297%22%20cy%3D%2242%22%20r%3D%223%22%20fill%3D%22%2323231f%22%2F%3E%3Cpath%20d%3D%22M74%2066Q92%2074%20112%2062%22%20fill%3D%22none%22%20stroke%3D%22%234a3f28%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M122%2048Q146%2050%20154%2064%22%20fill%3D%22none%22%20stroke%3D%22%23c98a4b%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E"
   },
   {
    "name": "dragonfly",
    "data": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20120%22%20width%3D%22480%22%20height%3D%22240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22120%22%20fill%3D%22%23dbe8ea%22%2F%3E%3Cpath%20d%3D%22M196%20120Q190%2070%20204%2018M214%20120Q214%2080%20226%2046M30%20120Q34%2084%2022%2052%22%20fill%3D%22none%22%20stroke%3D%22%237f9f78%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%2F%3E%3Cg%20fill%3D%22%23f7fbfb%22%20stroke%3D%22%237fa3ad%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22M100%2056Q70%2014%2046%2024Q44%2044%2098%2060Z%22%2F%3E%3Cpath%20d%3D%22M110%2056Q120%2010%20146%2014Q156%2034%20112%2060Z%22%2F%3E%3Cpath%20d%3D%22M98%2062Q58%2066%2050%2086Q72%2098%20104%2066Z%22%2F%3E%3Cpath%20d%3D%22M110%2064Q134%2096%20156%2088Q156%2068%20112%2060Z%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M108%2060L190%2072%22%20stroke%3D%22%232f6f86%22%20stroke-width%3D%227%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M128%2063v.1M146%2066v.1M164%2068.5v.1%22%20stroke%3D%22%23bfe0e6%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%2F%3E%3Cellipse%20cx%3D%22101%22%20cy%3D%2260%22%20rx%3D%2214%22%20ry%3D%229%22%20fill%3D%22%2324586b%22%2F%3E%3Ccircle%20cx%3D%2284%22%20cy%3D%2254%22%20r%3D%227%22%20fill%3D%22%23b5483a%22%2F%3E%3Ccircle%20cx%3D%2283%22%20cy%3D%2264%22%20r%3D%227%22%20fill%3D%22%23b5483a%22%2F%3E%3C%2Fsvg%3E"
   },
   {
    "name": "fern",
    "data": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20120%22%20width%3D%22480%22%20height%3D%22240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22120%22%20fill%3D%22%23dde8d6%22%2F%3E%3Cpath%20d%3D%22M0%2096Q120%2082%20240%2096V120H0Z%22%20fill%3D%22%237d9a72%22%2F%3E%3Cpath%20d%3D%22M112%20120L116%2056H126L130%20120Z%22%20fill%3D%22%236b4f3a%22%2F%3E%3Cpath%20d%3D%22M114%2072h14M113%2086h16M112%20100h17%22%20stroke%3D%22%234e3829%22%20stroke-width%3D%223%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%233f7a4a%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M121%2056Q86%2018%2032%2052%22%2F%3E%3Cpath%20d%3D%22M121%2056Q156%2018%20210%2052%22%2F%3E%3Cpath%20d%3D%22M121%2056Q92%2040%2054%2084%22%2F%3E%3Cpath%20d%3D%22M121%2056Q150%2040%20188%2084%22%2F%3E%3Cpath%20d%3D%22M121%2056Q112%2022%2084%2014%22%2F%3E%3Cpath%20d%3D%22M121%2056Q130%2022%20158%2014%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%235f9c62%22%20stroke-width%3D%2213%22%20stroke-dasharray%3D%223%204%22%3E%3Cpath%20d%3D%22M108%2044Q80%2028%2038%2048%22%2F%3E%3Cpath%20d%3D%22M134%2044Q162%2028%20204%2048%22%2F%3E%3Cpath%20d%3D%22M108%2054Q84%2052%2058%2080%22%2F%3E%3Cpath%20d%3D%22M134%2054Q158%2052%20184%2080%22%2F%3E%3Cpath%20d%3D%22M116%2040Q108%2024%2088%2016%22%2F%3E%3Cpath%20d%3D%22M126%2040Q134%2024%20154%2016%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E"
   },
   {
    "name": "fungi",
    "data": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20120%22%20width%3D%22480%22%20height%3D%22240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22120%22%20fill%3D%22%23e4e3d3%22%2F%3E%3Cpath%20d%3D%22M0%2090Q120%2080%20240%2090V120H0Z%22%20fill%3D%22%238c9a70%22%2F%3E%3Crect%20x%3D%2224%22%20y%3D%2274%22%20width%3D%22192%22%20height%3D%2232%22%20rx%3D%2216%22%20fill%3D%22%237a5a42%22%2F%3E%3Ccircle%20cx%3D%22202%22%20cy%3D%2290%22%20r%3D%2215%22%20fill%3D%22%23c7a67f%22%2F%3E%3Ccircle%20cx%3D%22202%22%20cy%3D%2290%22%20r%3D%228%22%20fill%3D%22none%22%20stroke%3D%22%238f6c4e%22%20stroke-width%3D%223%22%2F%3E%3Cpath%20d%3D%22M44%2086h84M60%2096h100%22%20stroke%3D%22%235e4431%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3Cg%20fill%3D%22%23f4ead6%22%3E%3Cpath%20d%3D%22M76%2078Q80%2060%2078%2052H90Q88%2062%2092%2078Z%22%2F%3E%3Cpath%20d%3D%22M116%2078Q120%2052%20117%2042H133Q130%2056%20135%2078Z%22%2F%3E%3Cpath%20d%3D%22M156%2078Q159%2064%20157%2058H167Q165%2066%20169%2078Z%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22%23d9772f%22%3E%3Cpath%20d%3D%22M58%2054Q64%2032%2084%2032Q104%2032%20110%2054Q84%2062%2058%2054Z%22%2F%3E%3Cpath%20d%3D%22M92%2044Q100%2016%20125%2016Q150%2016%20158%2044Q125%2054%2092%2044Z%22%2F%3E%3Cpath%20d%3D%22M142%2060Q146%2044%20162%2044Q178%2044%20182%2060Q162%2066%20142%2060Z%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M74%2042Q80%2038%2086%2038M110%2028Q118%2022%20128%2023M154%2051Q158%2048%20163%2049%22%20stroke%3D%22%23f3b27a%22%20stroke-width%3D%224%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E"
   },
   {
    "name": "eagle",
    "data": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20120%22%20width%3D%22480%22%20height%3D%22240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22120%22%20fill%3D%22%23cfdfea%22%2F%3E%3Cpath%20d%3D%22M0%20104L46%2084L88%20100L140%2078L192%2098L240%2086V120H0Z%22%20fill%3D%22%2393a9b0%22%2F%3E%3Ccircle%20cx%3D%22204%22%20cy%3D%2228%22%20r%3D%2213%22%20fill%3D%22%23f6e3ae%22%2F%3E%3Cpath%20d%3D%22M120%2052Q96%2030%2062%2036Q36%2038%2014%2052Q34%2050%2042%2056Q56%2052%2064%2060Q82%2058%20108%2068L106%2076L96%2094L120%2086L144%2094L134%2076L132%2068Q158%2058%20176%2060Q184%2052%20198%2056Q206%2050%20226%2052Q204%2038%20178%2036Q144%2030%20120%2052Z%22%20fill%3D%22%234a3a2e%22%2F%3E%3Cpath%20d%3D%22M66%2046Q94%2044%20112%2060M174%2046Q146%2044%20128%2060%22%20fill%3D%22none%22%20stroke%3D%22%238a6a4a%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M112%2052Q112%2038%20120%2034Q128%2038%20128%2052Z%22%20fill%3D%22%236d5038%22%2F%3E%3Cpath%20d%3D%22M117%2038L120%2028L123%2038Z%22%20fill%3D%22%23e8d9b8%22%2F%3E%3C%2Fsvg%3E"
   },
   {
    "name": "daisy",
    "data": "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20120%22%20width%3D%22480%22%20height%3D%22240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22120%22%20fill%3D%22%23e3ead9%22%2F%3E%3Cpath%20d%3D%22M0%20100Q120%2086%20240%20100V120H0Z%22%20fill%3D%22%23a3ad7c%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%236d8a58%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M70%20118Q74%2090%2068%2060%22%2F%3E%3Cpath%20d%3D%22M124%20118Q122%2080%20126%2050%22%2F%3E%3Cpath%20d%3D%22M178%20118Q174%2092%20182%2068%22%2F%3E%3Cpath%20d%3D%22M123%2098Q104%2094%2098%2080M124%2092Q144%2090%20150%2076%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23f0bf2f%22%20stroke-linecap%3D%22round%22%3E%3Ccircle%20cx%3D%2268%22%20cy%3D%2256%22%20r%3D%2213%22%20stroke-width%3D%2216%22%20stroke-dasharray%3D%221%209.2%22%2F%3E%3Ccircle%20cx%3D%22126%22%20cy%3D%2244%22%20r%3D%2217%22%20stroke-width%3D%2220%22%20stroke-dasharray%3D%221%2010.87%22%2F%3E%3Ccircle%20cx%3D%22182%22%20cy%3D%2264%22%20r%3D%2212%22%20stroke-width%3D%2215%22%20stroke-dasharray%3D%221%208.4%22%2F%3E%3C%2Fg%3E%3Cg%20fill%3D%22%23c7801f%22%3E%3Ccircle%20cx%3D%2268%22%20cy%3D%2256%22%20r%3D%2210%22%2F%3E%3Ccircle%20cx%3D%22126%22%20cy%3D%2244%22%20r%3D%2213%22%2F%3E%3Ccircle%20cx%3D%22182%22%20cy%3D%2264%22%20r%3D%229%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E"
   }
  ],
  "sounds": [],
  "theme": "warm",
  "allowCamera": true,
  "allowMic": true,
  "webPage": {
   "sends": "spot",
   "listens": "place",
   "choices": {
    "spot": [
     "Creek",
     "Fern gully",
     "Lookout"
    ]
   }
  }
 },
 "flashcards": {
  "version": 2,
  "name": "Flashcards & Quiz Trainer",
  "device": "web",
  "features": {
   "level": 4
  },
  "variables": [
   {
    "name": "index",
    "value": 0
   },
   {
    "name": "flipped",
    "value": 0
   },
   {
    "name": "score",
    "value": 0
   },
   {
    "name": "streak",
    "value": 0
   },
   {
    "name": "bestStreak",
    "value": 0,
    "remember": true
   },
   {
    "name": "retryMode",
    "value": 0
   },
   {
    "name": "done",
    "value": 0
   },
   {
    "name": "topic",
    "value": "all"
   },
   {
    "name": "shownTopic",
    "value": ""
   },
   {
    "name": "deck",
    "table": {
     "fields": [
      {
       "name": "front",
       "type": "text"
      },
      {
       "name": "back",
       "type": "text"
      },
      {
       "name": "topic",
       "type": "text"
      }
     ]
    },
    "value": [
     {
      "front": "What gas do plants take in for photosynthesis?",
      "back": "Carbon dioxide (CO2)",
      "topic": "Living things"
     },
     {
      "front": "What is the largest planet in our solar system?",
      "back": "Jupiter",
      "topic": "Space"
     },
     {
      "front": "Which continent is the Sahara Desert on?",
      "back": "Africa",
      "topic": "Geography"
     },
     {
      "front": "Which part of a cell contains its DNA?",
      "back": "The nucleus",
      "topic": "Living things"
     },
     {
      "front": "What force keeps planets in orbit around the Sun?",
      "back": "Gravity",
      "topic": "Space"
     },
     {
      "front": "What is the capital city of Australia?",
      "back": "Canberra",
      "topic": "Geography"
     },
     {
      "front": "What do we call an animal that eats only plants?",
      "back": "A herbivore",
      "topic": "Living things"
     },
     {
      "front": "Which planet is closest to the Sun?",
      "back": "Mercury",
      "topic": "Space"
     },
     {
      "front": "What is the largest ocean on Earth?",
      "back": "The Pacific Ocean",
      "topic": "Geography"
     },
     {
      "front": "What part of a plant takes in water from the soil?",
      "back": "The roots",
      "topic": "Living things"
     },
     {
      "front": "What does the Moon travel around?",
      "back": "Earth",
      "topic": "Space"
     },
     {
      "front": "What do we call the line around the middle of the Earth?",
      "back": "The equator",
      "topic": "Geography"
     }
    ]
   },
   {
    "name": "cards",
    "table": {
     "fields": [
      {
       "name": "front",
       "type": "text"
      },
      {
       "name": "back",
       "type": "text"
      },
      {
       "name": "topic",
       "type": "text"
      }
     ]
    },
    "value": []
   },
   {
    "name": "missed",
    "table": {
     "fields": [
      {
       "name": "front",
       "type": "text"
      },
      {
       "name": "back",
       "type": "text"
      },
      {
       "name": "topic",
       "type": "text"
      }
     ]
    },
    "value": []
   }
  ],
  "screens": [
   {
    "id": "s1",
    "name": "Study",
    "objects": [
     {
      "name": "HeaderRow",
      "kind": "container",
      "instanceVars": [],
      "instances": [
       {
        "id": "i2",
        "text": "",
        "visible": true,
        "vars": {},
        "layout": "row",
        "gap": 16,
        "padding": 0,
        "align": "center",
        "justify": "start",
        "wrap": false,
        "scroll": false,
        "color": "",
        "border": false,
        "popup": false,
        "x": 24,
        "y": 18,
        "w": 752,
        "h": 38
       }
      ]
     },
     {
      "name": "Title",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i3",
        "text": "Flashcards",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 320,
        "h": 36,
        "parent": "i2",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "StatsText",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i4",
        "text": "Score: 0  ·  Streak: 0  ·  Best: 0",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 416,
        "h": 28,
        "fill": true,
        "parent": "i2",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "CardPanel",
      "kind": "container",
      "instanceVars": [],
      "instances": [
       {
        "id": "i5",
        "text": "",
        "visible": true,
        "vars": {},
        "layout": "column",
        "gap": 16,
        "padding": 22,
        "align": "stretch",
        "justify": "start",
        "wrap": false,
        "scroll": false,
        "color": "#eef4ff",
        "border": true,
        "popup": false,
        "x": 24,
        "y": 74,
        "w": 752,
        "h": 300
       }
      ]
     },
     {
      "name": "TopicText",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i6",
        "text": "",
        "visible": true,
        "vars": {},
        "color": "#2f6fdd",
        "w": 704,
        "h": 28,
        "parent": "i5",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "CardText",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i7",
        "text": "",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 704,
        "h": 190,
        "fill": true,
        "parent": "i5",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "ActionRow",
      "kind": "container",
      "instanceVars": [],
      "instances": [
       {
        "id": "i8",
        "text": "",
        "visible": true,
        "vars": {},
        "layout": "row",
        "gap": 16,
        "padding": 0,
        "align": "stretch",
        "justify": "start",
        "wrap": false,
        "scroll": false,
        "color": "",
        "border": false,
        "popup": false,
        "x": 24,
        "y": 396,
        "w": 752,
        "h": 48
       }
      ]
     },
     {
      "name": "FlipButton",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i9",
        "text": "Flip card",
        "visible": true,
        "vars": {},
        "color": "#2f6fdd",
        "w": 220,
        "h": 48,
        "fill": true,
        "parent": "i8",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "GotItButton",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i10",
        "text": "Got it ✓",
        "visible": true,
        "vars": {},
        "color": "#2fa36b",
        "w": 240,
        "h": 48,
        "fill": true,
        "parent": "i8",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "MissedButton",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i11",
        "text": "Review again",
        "visible": true,
        "vars": {},
        "color": "#d97706",
        "w": 240,
        "h": 48,
        "fill": true,
        "parent": "i8",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "RetryButton",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i12",
        "text": "Retry missed",
        "visible": false,
        "vars": {},
        "color": "#7c3aed",
        "x": 24,
        "y": 396,
        "w": 360,
        "h": 48
       }
      ]
     },
     {
      "name": "FooterRow",
      "kind": "container",
      "instanceVars": [],
      "instances": [
       {
        "id": "i13",
        "text": "",
        "visible": true,
        "vars": {},
        "layout": "row",
        "gap": 16,
        "padding": 0,
        "align": "center",
        "justify": "start",
        "wrap": false,
        "scroll": false,
        "color": "",
        "border": false,
        "popup": false,
        "x": 24,
        "y": 462,
        "w": 752,
        "h": 44
       }
      ]
     },
     {
      "name": "RestartButton",
      "kind": "button",
      "instanceVars": [],
      "instances": [
       {
        "id": "i14",
        "text": "Restart deck",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 220,
        "h": 42,
        "parent": "i13",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "TipText",
      "kind": "text",
      "instanceVars": [],
      "instances": [
       {
        "id": "i15",
        "text": "Say your answer before you flip.",
        "visible": true,
        "vars": {},
        "color": "",
        "w": 512,
        "h": 36,
        "fill": true,
        "parent": "i13",
        "x": 0,
        "y": 0
       }
      ]
     },
     {
      "name": "EffectSound",
      "kind": "sound",
      "instanceVars": [],
      "instances": [
       {
        "id": "i16",
        "text": "",
        "visible": false,
        "vars": {},
        "sound": "chime",
        "player": false,
        "x": 24,
        "y": 520,
        "w": 260,
        "h": 52
       }
      ]
     }
    ],
    "events": [
     {
      "id": "e17",
      "else": false,
      "conds": [
       {
        "type": "onStart"
       }
      ],
      "actions": [
       {
        "type": "callFunction",
        "fn": "DealCards",
        "args": {}
       }
      ],
      "children": []
     },
     {
      "id": "e18",
      "else": false,
      "conds": [
       {
        "type": "onEmbedSends",
        "target": "WebPage",
        "message": "chooseTopic"
       }
      ],
      "actions": [
       {
        "type": "setVar",
        "var": "topic",
        "value": "WebPage.chooseTopic"
       },
       {
        "type": "callFunction",
        "fn": "DealCards",
        "args": {}
       }
      ],
      "children": []
     },
     {
      "id": "e19",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "FlipButton"
       }
      ],
      "actions": [
       {
        "type": "setVar",
        "var": "flipped",
        "value": "if(flipped == 1, 0, 1)"
       },
       {
        "type": "callFunction",
        "fn": "ShowCard",
        "args": {}
       }
      ],
      "children": []
     },
     {
      "id": "e20",
      "else": false,
      "conds": [],
      "actions": [],
      "children": [],
      "comment": "When retrying, a card you get leaves the missed pile, and one you don't goes to the back of it"
     },
     {
      "id": "e21",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "GotItButton"
       }
      ],
      "actions": [
       {
        "type": "addTo",
        "value": "1",
        "var": "score"
       },
       {
        "type": "addTo",
        "value": "1",
        "var": "streak"
       },
       {
        "type": "setSound",
        "target": "EffectSound",
        "sound": "chime"
       },
       {
        "type": "playSound",
        "target": "EffectSound"
       }
      ],
      "children": [
       {
        "id": "e22",
        "else": false,
        "conds": [
         {
          "type": "compareVar",
          "var": "streak",
          "op": ">",
          "value": "bestStreak"
         }
        ],
        "actions": [
         {
          "type": "setVar",
          "var": "bestStreak",
          "value": "streak"
         }
        ],
        "children": []
       },
       {
        "id": "e23",
        "else": false,
        "conds": [],
        "actions": [
         {
          "type": "setText",
          "target": "StatsText",
          "value": "\"Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}\""
         },
         {
          "type": "setVar",
          "var": "flipped",
          "value": "0"
         }
        ],
        "children": []
       },
       {
        "id": "e24",
        "else": false,
        "conds": [
         {
          "type": "compareVar",
          "var": "retryMode",
          "op": "=",
          "value": "0"
         }
        ],
        "actions": [
         {
          "type": "addTo",
          "value": "1",
          "var": "index"
         }
        ],
        "children": []
       },
       {
        "id": "e25",
        "else": true,
        "conds": [],
        "actions": [
         {
          "type": "tableRemove",
          "index": "index",
          "table": "missed"
         }
        ],
        "children": []
       },
       {
        "id": "e26",
        "else": false,
        "conds": [],
        "actions": [
         {
          "type": "callFunction",
          "fn": "ShowCard",
          "args": {}
         }
        ],
        "children": []
       }
      ]
     },
     {
      "id": "e27",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "MissedButton"
       }
      ],
      "actions": [
       {
        "type": "setVar",
        "var": "streak",
        "value": "0"
       },
       {
        "type": "setSound",
        "target": "EffectSound",
        "sound": "oops"
       },
       {
        "type": "playSound",
        "target": "EffectSound"
       }
      ],
      "children": [
       {
        "id": "e28",
        "else": false,
        "conds": [
         {
          "type": "compareVar",
          "var": "retryMode",
          "op": "=",
          "value": "0"
         }
        ],
        "actions": [
         {
          "type": "tableAdd",
          "table": "missed",
          "values": {
           "front": "cards[index].front",
           "back": "cards[index].back",
           "topic": "cards[index].topic"
          }
         }
        ],
        "children": []
       },
       {
        "id": "e29",
        "else": true,
        "conds": [],
        "actions": [
         {
          "type": "tableAdd",
          "table": "missed",
          "values": {
           "front": "missed[index].front",
           "back": "missed[index].back",
           "topic": "missed[index].topic"
          }
         },
         {
          "type": "tableRemove",
          "index": "index",
          "table": "missed"
         }
        ],
        "children": []
       },
       {
        "id": "e30",
        "else": false,
        "conds": [],
        "actions": [
         {
          "type": "setText",
          "target": "StatsText",
          "value": "\"Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}\""
         },
         {
          "type": "addTo",
          "value": "if(retryMode == 0, 1, 0)",
          "var": "index"
         },
         {
          "type": "setVar",
          "var": "flipped",
          "value": "0"
         },
         {
          "type": "callFunction",
          "fn": "ShowCard",
          "args": {}
         }
        ],
        "children": []
       }
      ]
     },
     {
      "id": "e31",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "RetryButton"
       }
      ],
      "actions": [
       {
        "type": "setVar",
        "var": "retryMode",
        "value": "1"
       },
       {
        "type": "setVar",
        "var": "index",
        "value": "0"
       },
       {
        "type": "setVar",
        "var": "flipped",
        "value": "0"
       },
       {
        "type": "callFunction",
        "fn": "ShowCard",
        "args": {}
       }
      ],
      "children": []
     },
     {
      "id": "e32",
      "else": false,
      "conds": [
       {
        "type": "onClicked",
        "target": "RestartButton"
       }
      ],
      "actions": [
       {
        "type": "callFunction",
        "fn": "DealCards",
        "args": {}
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
  "functions": [
   {
    "id": "f33",
    "name": "DealCards",
    "params": [],
    "events": [
     {
      "id": "e34",
      "else": false,
      "conds": [],
      "actions": [],
      "children": [],
      "comment": "Puts one topic's cards in play, or all of them when topic is \"all\""
     },
     {
      "id": "e35",
      "else": false,
      "conds": [],
      "actions": [
       {
        "type": "tableClear",
        "table": "cards"
       },
       {
        "type": "tableClear",
        "table": "missed"
       },
       {
        "type": "setVar",
        "var": "index",
        "value": "0"
       },
       {
        "type": "setVar",
        "var": "flipped",
        "value": "0"
       },
       {
        "type": "setVar",
        "var": "score",
        "value": "0"
       },
       {
        "type": "setVar",
        "var": "streak",
        "value": "0"
       },
       {
        "type": "setVar",
        "var": "retryMode",
        "value": "0"
       }
      ],
      "children": []
     },
     {
      "id": "e36",
      "else": false,
      "conds": [
       {
        "type": "forEachRow",
        "table": "deck"
       },
       {
        "type": "compareVar",
        "var": "topic",
        "op": "=",
        "value": "\"all\""
       },
       {
        "type": "compareValues",
        "left": "row.topic",
        "op": "=",
        "right": "topic"
       }
      ],
      "actions": [
       {
        "type": "tableAdd",
        "table": "cards",
        "values": {
         "front": "row.front",
         "back": "row.back",
         "topic": "row.topic"
        }
       }
      ],
      "children": [],
      "or": true
     },
     {
      "id": "e37",
      "else": false,
      "conds": [],
      "actions": [
       {
        "type": "setText",
        "target": "StatsText",
        "value": "\"Score: {score}  ·  Streak: {streak}  ·  Best: {bestStreak}\""
       },
       {
        "type": "callFunction",
        "fn": "ShowCard",
        "args": {}
       }
      ],
      "children": []
     }
    ]
   },
   {
    "id": "f38",
    "name": "ShowCard",
    "params": [],
    "events": [
     {
      "id": "e39",
      "else": false,
      "conds": [
       {
        "type": "compareVar",
        "var": "retryMode",
        "op": "=",
        "value": "0"
       },
       {
        "type": "compareVar",
        "var": "index",
        "op": "<",
        "value": "count(cards)"
       }
      ],
      "actions": [
       {
        "type": "setVar",
        "var": "done",
        "value": "0"
       },
       {
        "type": "callFunction",
        "fn": "ShowTopic",
        "args": {
         "name": "cards[index].topic"
        }
       },
       {
        "type": "setText",
        "target": "TopicText",
        "value": "\"{cards[index].topic}  ·  Card {index + 1} of {count(cards)}\""
       },
       {
        "type": "setText",
        "target": "CardText",
        "value": "if(flipped == 1, cards[index].back, cards[index].front)"
       },
       {
        "type": "setText",
        "target": "FlipButton",
        "value": "if(flipped == 1, \"Show question\", \"Flip card\")"
       },
       {
        "type": "setVisible",
        "visible": "show",
        "target": "ActionRow"
       },
       {
        "type": "setVisible",
        "visible": "hide",
        "target": "RetryButton"
       }
      ],
      "children": []
     },
     {
      "id": "e40",
      "else": true,
      "conds": [
       {
        "type": "compareVar",
        "var": "retryMode",
        "op": "=",
        "value": "1"
       },
       {
        "type": "compareVar",
        "var": "index",
        "op": "<",
        "value": "count(missed)"
       }
      ],
      "actions": [
       {
        "type": "setVar",
        "var": "done",
        "value": "0"
       },
       {
        "type": "callFunction",
        "fn": "ShowTopic",
        "args": {
         "name": "missed[index].topic"
        }
       },
       {
        "type": "setText",
        "target": "TopicText",
        "value": "\"Retry missed  ·  {missed[index].topic}  ·  {count(missed)} to go\""
       },
       {
        "type": "setText",
        "target": "CardText",
        "value": "if(flipped == 1, missed[index].back, missed[index].front)"
       },
       {
        "type": "setText",
        "target": "FlipButton",
        "value": "if(flipped == 1, \"Show question\", \"Flip card\")"
       },
       {
        "type": "setVisible",
        "visible": "show",
        "target": "ActionRow"
       },
       {
        "type": "setVisible",
        "visible": "hide",
        "target": "RetryButton"
       }
      ],
      "children": []
     },
     {
      "id": "e41",
      "else": true,
      "conds": [],
      "actions": [
       {
        "type": "setVar",
        "var": "done",
        "value": "1"
       },
       {
        "type": "setText",
        "target": "TopicText",
        "value": "\"Session complete\""
       },
       {
        "type": "setText",
        "target": "CardText",
        "value": "if(count(missed) > 0, \"Round finished! Score: {score}. Choose Retry missed to practise the {count(missed)} card(s) you marked.\", \"Every card mastered! Final score: {score}.\")"
       },
       {
        "type": "setVisible",
        "visible": "hide",
        "target": "ActionRow"
       }
      ],
      "children": [
       {
        "id": "e42",
        "else": false,
        "conds": [
         {
          "type": "compareValues",
          "left": "count(missed)",
          "op": ">",
          "right": "0"
         }
        ],
        "actions": [
         {
          "type": "setVisible",
          "visible": "show",
          "target": "RetryButton"
         }
        ],
        "children": []
       },
       {
        "id": "e43",
        "else": true,
        "conds": [],
        "actions": [
         {
          "type": "setVisible",
          "visible": "hide",
          "target": "RetryButton"
         },
         {
          "type": "setSound",
          "target": "EffectSound",
          "sound": "win"
         },
         {
          "type": "playSound",
          "target": "EffectSound"
         },
         {
          "type": "callFunction",
          "fn": "SendDone",
          "args": {}
         }
        ],
        "children": []
       }
      ]
     }
    ]
   },
   {
    "id": "f44",
    "name": "ShowTopic",
    "params": [
     "name"
    ],
    "events": [
     {
      "id": "e45",
      "else": false,
      "conds": [],
      "actions": [],
      "children": [],
      "comment": "This and SendDone are for a web page the app is in. Site Builder's Revision site template has one"
     },
     {
      "id": "e46",
      "else": false,
      "conds": [
       {
        "type": "compareVar",
        "var": "shownTopic",
        "op": "≠",
        "value": "name"
       }
      ],
      "actions": [
       {
        "type": "setVar",
        "var": "shownTopic",
        "value": "name"
       },
       {
        "type": "sendToEmbed",
        "target": "WebPage",
        "message": "topic",
        "value": "name"
       }
      ],
      "children": []
     }
    ]
   },
   {
    "id": "f47",
    "name": "SendDone",
    "params": [],
    "events": [
     {
      "id": "e48",
      "else": false,
      "conds": [
       {
        "type": "compareVar",
        "var": "topic",
        "op": "=",
        "value": "\"Living things\""
       },
       {
        "type": "compareVar",
        "var": "topic",
        "op": "=",
        "value": "\"all\""
       }
      ],
      "actions": [
       {
        "type": "sendToEmbed",
        "target": "WebPage",
        "message": "livingDone",
        "value": "\"yes\""
       }
      ],
      "children": [],
      "or": true
     },
     {
      "id": "e49",
      "else": false,
      "conds": [
       {
        "type": "compareVar",
        "var": "topic",
        "op": "=",
        "value": "\"Space\""
       },
       {
        "type": "compareVar",
        "var": "topic",
        "op": "=",
        "value": "\"all\""
       }
      ],
      "actions": [
       {
        "type": "sendToEmbed",
        "target": "WebPage",
        "message": "spaceDone",
        "value": "\"yes\""
       }
      ],
      "children": [],
      "or": true
     },
     {
      "id": "e50",
      "else": false,
      "conds": [
       {
        "type": "compareVar",
        "var": "topic",
        "op": "=",
        "value": "\"Geography\""
       },
       {
        "type": "compareVar",
        "var": "topic",
        "op": "=",
        "value": "\"all\""
       }
      ],
      "actions": [
       {
        "type": "sendToEmbed",
        "target": "WebPage",
        "message": "geographyDone",
        "value": "\"yes\""
       }
      ],
      "children": [],
      "or": true
     }
    ]
   }
  ],
  "assets": [],
  "sounds": [],
  "phones": true,
  "webPage": {
   "sends": "topic, livingDone, spaceDone, geographyDone",
   "listens": "chooseTopic",
   "choices": {
    "topic": [
     "Living things",
     "Space",
     "Geography"
    ],
    "livingDone": [
     "yes"
    ],
    "spaceDone": [
     "yes"
    ],
    "geographyDone": [
     "yes"
    ]
   }
  }
 }
};

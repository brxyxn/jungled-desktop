export namespace main {
	
	export class PhotoEntry {
	    id: string;
	    fileName: string;
	    addedAt: string;
	
	    static createFrom(source: any = {}) {
	        return new PhotoEntry(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.fileName = source["fileName"];
	        this.addedAt = source["addedAt"];
	    }
	}
	export class WateringEvent {
	    date: string;
	
	    static createFrom(source: any = {}) {
	        return new WateringEvent(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.date = source["date"];
	    }
	}
	export class Plant {
	    id: string;
	    nickname: string;
	    source: string;
	    speciesId: number;
	    speciesSlug: string;
	    commonName: string;
	    scientificName: string;
	    wateringIntervalDays: number;
	    sunlight: string[];
	    careLevel: string;
	    description: string;
	    thumbnailUrl: string;
	    thumbnailFile: string;
	    addedAt: string;
	    photos: PhotoEntry[];
	    wateringEvents: WateringEvent[];
	
	    static createFrom(source: any = {}) {
	        return new Plant(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.nickname = source["nickname"];
	        this.source = source["source"];
	        this.speciesId = source["speciesId"];
	        this.speciesSlug = source["speciesSlug"];
	        this.commonName = source["commonName"];
	        this.scientificName = source["scientificName"];
	        this.wateringIntervalDays = source["wateringIntervalDays"];
	        this.sunlight = source["sunlight"];
	        this.careLevel = source["careLevel"];
	        this.description = source["description"];
	        this.thumbnailUrl = source["thumbnailUrl"];
	        this.thumbnailFile = source["thumbnailFile"];
	        this.addedAt = source["addedAt"];
	        this.photos = this.convertValues(source["photos"], PhotoEntry);
	        this.wateringEvents = this.convertValues(source["wateringEvents"], WateringEvent);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class SpeciesSummary {
	    source: string;
	    speciesId: number;
	    speciesSlug: string;
	    commonName: string;
	    scientificName: string;
	    thumbnailUrl: string;
	
	    static createFrom(source: any = {}) {
	        return new SpeciesSummary(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.source = source["source"];
	        this.speciesId = source["speciesId"];
	        this.speciesSlug = source["speciesSlug"];
	        this.commonName = source["commonName"];
	        this.scientificName = source["scientificName"];
	        this.thumbnailUrl = source["thumbnailUrl"];
	    }
	}
	export class SearchResult {
	    source: string;
	    warning: string;
	    results: SpeciesSummary[];
	
	    static createFrom(source: any = {}) {
	        return new SearchResult(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.source = source["source"];
	        this.warning = source["warning"];
	        this.results = this.convertValues(source["results"], SpeciesSummary);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class Settings {
	    perenualApiKey: string;
	
	    static createFrom(source: any = {}) {
	        return new Settings(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.perenualApiKey = source["perenualApiKey"];
	    }
	}
	

}


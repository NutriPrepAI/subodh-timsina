// Roman Nepali word bank; used by both offline and online game modes.
export const categories = {
  food: {"name":"Khanekura","icon":"🍛","words":["Momo","Chowmein","Sel roti","Dal bhat","Gundruk","Dhido","Chatpate","Pani puri","Samosa","Jeri","Dahi","Achar","Chiya","Coffee","Lassi","Khir","Thukpa","Yomari","Sukuti","Khaja","Roti","Phapar","Alu","Suntala","Aap","Kera","Anar","Kagati","Khichadi","Haluwa","Chana","Bhuteko makai","Chiura","Pakauda","Biryani","Pulau"]},
  places: {"name":"Thau haru","icon":"🏔️","words":["Kathmandu","Pokhara","Chitwan","Lumbini","Janakpur","Dharan","Bhaktapur","Ilam","Dhulikhel","Namche","Mustang","Rara taal","Phewa taal","Sagarmatha","Pashupatinath","Swayambhu","Boudha","Ghandruk","Langtang","Gosaikunda","Nepalgunj","Biratnagar","Mahendranagar","Bandipur","Nagarkot","Kakani","Palpa","Sauraha","Patan","Jomsom"]},
  things: {"name":"Saman","icon":"🎒","words":["Mobile","Chhata","Jhola","Chasma","Ghadi","Kitab","Kalam","Kursi","Aina","Tala","Chabi","Jutta","Topi","Torch","Kaiyo","Cup","Plate","Chamcha","Takiya","Kambal","Radio","Camera","Wrench","Kucho","Sabun","Tauliya","Bottle","Dustbin","Cycle","Helmet","Kapi","Pankha","Chulo","Pressure cooker","Calendar"]},
  animals: {"name":"Janawar","icon":"🐯","words":["Bagh","Bhalu","Hatti","Gaida","Kukur","Biralo","Gai","Bhaisi","Bakhra","Ghoda","Kharayo","Badar","Mriga","Syal","Chituwa","Bwanso","Giddha","Danphe","Mayur","Suga","Kaag","Parewa","Hans","Kukhura","Machha","Gohi","Sarpa","Bhyaguta","Putali","Mauri","Kamila","Kachhuwa","Gangato","Unt"]},
  festival: {"name":"Chadparwa ra sanskriti","icon":"🪔","words":["Dashain","Tihar","Holi","Teej","Chhath","Lhosar","Newari bhoj","Maghe sankranti","Buddha jayanti","Indra jatra","Gai jatra","Shivaratri","Deusi","Bhailo","Tika","Jamara","Rangoli","Diyo","Madal","Sarangi","Panche baja","Dhaka topi","Daura suruwal","Gunyu cholo","Changa","Ping","Mala","Puja","Rath","Lakhe","Bhajan","Janai purnima"]},
  sports: {"name":"Khelkud","icon":"⚽","words":["Football","Cricket","Volleyball","Basketball","Tennis","Badminton","Kabaddi","Dandi biyo","Chess","Carrom","Ludo","Paudi","Daud","Kusti","Yoga","Cycle daud","Boxing","Table tennis","Hockey","Golf","Dori tanne","Skating","Dhanush baan","Changa udaune","Long jump","High jump"]},
  jobs: {"name":"Pesha","icon":"👩‍🍳","words":["Shikshak","Doctor","Nurse","Engineer","Patrakar","Kisan","Chalak","Pilot","Prahari","Sainik","Wakil","Badhai","Darji","Byapari","Chitrakar","Gayak","Nartak","Abhineta","Kheladi","Mistri","Photographer","Pujari","Hulaki","Cook","Majhi","Sunar","Plumber","Bijuli mistri","Lekhak","Barber"]},
  nature: {"name":"Prakriti","icon":"🍃","words":["Himal","Pahad","Nadi","Taal","Jharana","Jungle","Phool","Gulab","Laliguras","Gham","Chandrama","Tara","Badal","Indreni","Hiu","Kuhira","Pani","Andhi","Chatyang","Samudra","Marubhumi","Dhunga","Mato","Baluwa","Ghas","Pipal","Bans","Neem","Salla","Hawa"]}
};
export const randomIndex = (n) => Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * n);
export const shuffle = arr => {const copy=[...arr];for(let i=copy.length-1;i>0;i--){let j=randomIndex(i+1);[copy[i],copy[j]]=[copy[j],copy[i]]}return copy};
export function pickWord(category, previous='') {
  const key = category==='mix' ? Object.keys(categories)[randomIndex(Object.keys(categories).length)] : category;
  const pool=categories[key].words.filter(w=>w!==previous);
  return {word:pool[randomIndex(pool.length)],category:key};
}
